import { test } from 'node:test';
import assert from 'node:assert/strict';
import { prepareImageReview } from '../../src/admin/imageOptimization.ts';

for (const mode of ['native', 'png', 'null', 'throw', 'failure']) {
  test('preparação WebP - ' + mode, async t => {
    const previous = {Image:globalThis.Image, document:globalThis.document};
    t.after(() => Object.assign(globalThis, previous));
    const blob = new Blob(['sample'], {type:'image/webp'});
    let attempts = 0;
    globalThis.Image = class {
      naturalWidth = 1800;
      naturalHeight = 900;
      async decode() {}
      removeAttribute() {}
    };
    globalThis.document = {createElement: () => ({
      getContext() { return {canvas:this, drawImage(){}, getImageData: () => ({width:this.width})}; },
      toBlob(done) {
        attempts++;
        if (mode === 'throw') throw new Error('unsupported');
        done(mode === 'native' ? blob : mode === 'png' ? new Blob(['png'], {type:'image/png'}) : null);
      },
    })};
    const widths = [], progress = [];
    const operation = prepareImageReview(new File(['test'], 'test.jpg', {type:'image/jpeg'}), async pixels => {
      if (mode === 'failure') throw new Error('encoder failed');
      widths.push(pixels.width);
      return blob;
    }, message => progress.push(message));
    if (mode === 'failure') return assert.rejects(operation, /encoder failed/);
    const review = await operation;
    try {
      assert.equal(attempts, mode === 'native' ? 2 : 1);
      assert.deepEqual(widths, mode === 'native' ? [] : [480,1600]);
      assert.equal(review.confirm().thumbnail.type, 'image/webp');
      assert.equal(review.confirm().detail.type, 'image/webp');
      assert.equal(progress.length, 2);
    } finally { review.dispose(); }
  });
}
