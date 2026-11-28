// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC1155} from "@openzeppelin/contracts/token/ERC1155/IERC1155.sol";
import {IERC2981} from "@openzeppelin/contracts/interfaces/IERC2981.sol";
import {IERC165} from "@openzeppelin/contracts/utils/introspection/IERC165.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title WindowSeatMarket
 * @notice A simple, non-custodial fixed-price marketplace for ERC-1155 tokens,
 *         priced in the native currency (AVAX on Avalanche).
 *
 * - Sellers keep their tokens until a sale; they only grant the market
 *   setApprovalForAll. A listing becomes unfillable if the seller moves the tokens.
 * - Partial fills are supported (buy some of a listed quantity).
 * - On each sale: marketplace fee -> feeRecipient, ERC-2981 royalty -> creator,
 *   remainder -> seller.
 * - `getListings` lets a frontend read the book without an indexer (fine for testnet scale).
 */
contract WindowSeatMarket is ReentrancyGuard, Ownable {
    struct Listing {
        address seller;
        address token;
        uint256 id;
        uint256 amount; // remaining quantity
        uint256 price; // per unit, in wei
        bool active;
    }

    uint96 public constant MAX_FEE_BPS = 1000; // 10%

    uint256 public nextListingId = 1;
    mapping(uint256 => Listing) public listings;

    uint96 public feeBps;
    address public feeRecipient;

    event Listed(uint256 indexed listingId, address indexed seller, address indexed token, uint256 id, uint256 amount, uint256 price);
    event Purchased(uint256 indexed listingId, address indexed buyer, uint256 amount, uint256 totalPaid, uint256 fee, uint256 royalty);
    event Cancelled(uint256 indexed listingId);
    event PriceUpdated(uint256 indexed listingId, uint256 price);
    event FeeUpdated(uint96 feeBps, address feeRecipient);

    error NotSeller();
    error InactiveListing();
    error InvalidAmount();
    error InvalidPrice();
    error NotApproved();
    error InsufficientBalance();
    error WrongPayment(uint256 expected, uint256 sent);
    error FeeTooHigh();
    error TransferFailed();

    constructor(address owner_, uint96 feeBps_, address feeRecipient_) Ownable(owner_) {
        if (feeBps_ > MAX_FEE_BPS) revert FeeTooHigh();
        feeBps = feeBps_;
        feeRecipient = feeRecipient_;
    }

    // ------------------------------------------------------------------ selling

    function list(address token, uint256 id, uint256 amount, uint256 price) external returns (uint256 listingId) {
        if (amount == 0) revert InvalidAmount();
        if (price == 0) revert InvalidPrice();
        if (IERC1155(token).balanceOf(msg.sender, id) < amount) revert InsufficientBalance();
        if (!IERC1155(token).isApprovedForAll(msg.sender, address(this))) revert NotApproved();
        listingId = nextListingId++;
        listings[listingId] = Listing(msg.sender, token, id, amount, price, true);
        emit Listed(listingId, msg.sender, token, id, amount, price);
    }

    function updatePrice(uint256 listingId, uint256 price) external {
        Listing storage l = listings[listingId];
        if (l.seller != msg.sender) revert NotSeller();
        if (!l.active) revert InactiveListing();
        if (price == 0) revert InvalidPrice();
        l.price = price;
        emit PriceUpdated(listingId, price);
    }

    function cancel(uint256 listingId) external {
        Listing storage l = listings[listingId];
        if (l.seller != msg.sender && msg.sender != owner()) revert NotSeller();
        if (!l.active) revert InactiveListing();
        l.active = false;
        emit Cancelled(listingId);
    }

    // ------------------------------------------------------------------ buying

    function buy(uint256 listingId, uint256 amount) external payable nonReentrant {
        Listing storage l = listings[listingId];
        if (!l.active) revert InactiveListing();
        if (amount == 0 || amount > l.amount) revert InvalidAmount();
        uint256 total = l.price * amount;
        if (msg.value != total) revert WrongPayment(total, msg.value);

        // effects
        l.amount -= amount;
        if (l.amount == 0) l.active = false;

        // payouts
        uint256 fee = (total * feeBps) / 10_000;
        uint256 royalty;
        address royaltyReceiver;
        if (_supportsRoyalties(l.token)) {
            (royaltyReceiver, royalty) = IERC2981(l.token).royaltyInfo(l.id, total);
            if (royaltyReceiver == address(0)) royalty = 0;
            if (royalty + fee > total) royalty = total - fee;
        }
        uint256 sellerProceeds = total - fee - royalty;

        // interaction: transfer token first (reverts if seller no longer owns / revoked approval)
        IERC1155(l.token).safeTransferFrom(l.seller, msg.sender, l.id, amount, "");

        _pay(feeRecipient, fee);
        _pay(royaltyReceiver, royalty);
        _pay(l.seller, sellerProceeds);

        emit Purchased(listingId, msg.sender, amount, total, fee, royalty);
    }

    // ------------------------------------------------------------------ views

    /// Returns listings with ids in [fromId, fromId+count). Inactive ones are included (check `active`).
    function getListings(uint256 fromId, uint256 count) external view returns (uint256[] memory ids, Listing[] memory out) {
        if (fromId == 0) fromId = 1;
        uint256 end = fromId + count;
        if (end > nextListingId) end = nextListingId;
        uint256 n = end > fromId ? end - fromId : 0;
        ids = new uint256[](n);
        out = new Listing[](n);
        for (uint256 i = 0; i < n; i++) {
            ids[i] = fromId + i;
            out[i] = listings[fromId + i];
        }
    }

    // ------------------------------------------------------------------ admin

    function setFee(uint96 feeBps_, address feeRecipient_) external onlyOwner {
        if (feeBps_ > MAX_FEE_BPS) revert FeeTooHigh();
        feeBps = feeBps_;
        feeRecipient = feeRecipient_;
        emit FeeUpdated(feeBps_, feeRecipient_);
    }

    // ------------------------------------------------------------------ internals

    function _supportsRoyalties(address token) internal view returns (bool) {
        try IERC165(token).supportsInterface(type(IERC2981).interfaceId) returns (bool ok) {
            return ok;
        } catch {
            return false;
        }
    }

    function _pay(address to, uint256 value) internal {
        if (value == 0 || to == address(0)) return;
        (bool ok, ) = payable(to).call{value: value}("");
        if (!ok) revert TransferFailed();
    }
}
