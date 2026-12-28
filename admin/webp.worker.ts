// Single-threaded encoder for devices without native canvas WebP output.
import createEncoder from '@jsquash/webp/codec/enc/webp_enc.js';
import wasmUrl from '@jsquash/webp/codec/enc/webp_enc.wasm?url';
import { defaultOptions } from '@jsquash/webp/meta.js';

const encoder = createEncoder({locateFile: () => wasmUrl});
self.onmessage = async ({data}: MessageEvent<{rgba: ArrayBuffer; width: number; height: number; quality: number}>) => {
  try {
    const module = await encoder;
    const result = module.encode(new Uint8Array(data.rgba), data.width, data.height,
      {...defaultOptions, quality: Math.round(data.quality * 100)});
    self.postMessage(result?.length ? new Blob([new Uint8Array(result)], {type:'image/webp'}) : null);
  } catch {
    self.postMessage(null);
  }
};
