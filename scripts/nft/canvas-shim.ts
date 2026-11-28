// Lets the game's browser pixel-art code (which calls document.createElement('canvas'))
// run in Node by backing it with @napi-rs/canvas. Import this BEFORE any art module.
import { createCanvas } from '@napi-rs/canvas';

(globalThis as unknown as { document: unknown }).document = {
  createElement(tag: string) {
    if (tag !== 'canvas') throw new Error(`canvas-shim: unsupported element <${tag}>`);
    return createCanvas(1, 1);
  },
};
