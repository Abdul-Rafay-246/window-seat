// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC1155} from "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import {ERC1155Supply} from "@openzeppelin/contracts/token/ERC1155/extensions/ERC1155Supply.sol";
import {ERC2981} from "@openzeppelin/contracts/token/common/ERC2981.sol";
import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

/**
 * @title WindowSeatCollectibles
 * @notice ERC-1155 collection for the in-game artifacts of WINDOW SEAT.
 *
 * Token ID scheme (kept in sync with src/chain/tokens.ts):
 *   1 .. postcardCount           -> city postcards (one per destination)
 *   1001 .. 1000 + itemCount     -> souvenirs, decorations, furniture and cabin finishes
 *
 * Minting:
 *   - mintClaim / mintClaimBatch: called by a trusted relayer (MINTER_ROLE) so players
 *     can receive NFTs without paying gas.
 *   - claim / claimBatch: optional self-claim (player pays gas) when `openClaim` is on.
 *   Each address can claim each token id once.
 *
 * Royalties use ERC-2981 and are honoured by WindowSeatMarket.
 */
contract WindowSeatCollectibles is ERC1155, ERC1155Supply, ERC2981, AccessControl {
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");

    string public constant name = "Window Seat Collectibles";
    string public constant symbol = "WSEAT";

    uint256 public constant ITEM_OFFSET = 1000;

    string private _baseTokenURI;
    uint256 public postcardCount;
    uint256 public itemCount;
    bool public openClaim;

    /// player => token id => already claimed
    mapping(address => mapping(uint256 => bool)) public claimed;

    event Claimed(address indexed player, uint256 indexed id, bool viaRelayer);
    event BaseURIUpdated(string baseURI);
    event TokenCountsUpdated(uint256 postcards, uint256 items);
    event OpenClaimUpdated(bool open);

    error InvalidToken(uint256 id);
    error AlreadyClaimed(address player, uint256 id);
    error ClaimClosed();

    constructor(
        string memory baseURI_,
        uint256 postcards_,
        uint256 items_,
        address admin_,
        address royaltyReceiver_,
        uint96 royaltyBps_
    ) ERC1155("") {
        _baseTokenURI = baseURI_;
        postcardCount = postcards_;
        itemCount = items_;
        _grantRole(DEFAULT_ADMIN_ROLE, admin_);
        _grantRole(MINTER_ROLE, admin_);
        _setDefaultRoyalty(royaltyReceiver_, royaltyBps_);
    }

    // ------------------------------------------------------------------ views

    function isValidToken(uint256 id) public view returns (bool) {
        return (id >= 1 && id <= postcardCount) || (id > ITEM_OFFSET && id <= ITEM_OFFSET + itemCount);
    }

    function uri(uint256 id) public view override returns (string memory) {
        return string.concat(_baseTokenURI, Strings.toString(id), ".json");
    }

    /// Collection-level metadata (OpenSea-style contractURI)
    function contractURI() external view returns (string memory) {
        return string.concat(_baseTokenURI, "collection.json");
    }

    function baseURI() external view returns (string memory) {
        return _baseTokenURI;
    }

    /// Which of `ids` has `player` already claimed (handy for the relayer and UI).
    function claimedBatch(address player, uint256[] calldata ids) external view returns (bool[] memory out) {
        out = new bool[](ids.length);
        for (uint256 i = 0; i < ids.length; i++) out[i] = claimed[player][ids[i]];
    }

    // ------------------------------------------------------------------ minting

    function mintClaim(address to, uint256 id) external onlyRole(MINTER_ROLE) {
        _claim(to, id, true);
    }

    function mintClaimBatch(address to, uint256[] calldata ids) external onlyRole(MINTER_ROLE) {
        for (uint256 i = 0; i < ids.length; i++) _claim(to, ids[i], true);
    }

    function claim(uint256 id) external {
        if (!openClaim) revert ClaimClosed();
        _claim(msg.sender, id, false);
    }

    function claimBatch(uint256[] calldata ids) external {
        if (!openClaim) revert ClaimClosed();
        for (uint256 i = 0; i < ids.length; i++) _claim(msg.sender, ids[i], false);
    }

    function _claim(address to, uint256 id, bool viaRelayer) internal {
        if (!isValidToken(id)) revert InvalidToken(id);
        if (claimed[to][id]) revert AlreadyClaimed(to, id);
        claimed[to][id] = true;
        _mint(to, id, 1, "");
        emit Claimed(to, id, viaRelayer);
    }

    // ------------------------------------------------------------------ admin

    function setBaseURI(string calldata baseURI_) external onlyRole(DEFAULT_ADMIN_ROLE) {
        _baseTokenURI = baseURI_;
        emit BaseURIUpdated(baseURI_);
    }

    function setTokenCounts(uint256 postcards_, uint256 items_) external onlyRole(DEFAULT_ADMIN_ROLE) {
        postcardCount = postcards_;
        itemCount = items_;
        emit TokenCountsUpdated(postcards_, items_);
    }

    function setOpenClaim(bool open_) external onlyRole(DEFAULT_ADMIN_ROLE) {
        openClaim = open_;
        emit OpenClaimUpdated(open_);
    }

    function setDefaultRoyalty(address receiver, uint96 bps) external onlyRole(DEFAULT_ADMIN_ROLE) {
        _setDefaultRoyalty(receiver, bps);
    }

    // ------------------------------------------------------------------ overrides

    function _update(address from, address to, uint256[] memory ids, uint256[] memory values)
        internal
        override(ERC1155, ERC1155Supply)
    {
        super._update(from, to, ids, values);
    }

    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC1155, ERC2981, AccessControl)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
