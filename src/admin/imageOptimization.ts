const KIB = 1024;
const WEBP = 'image/webp';
const ACCEPTED = new Set(['image/jpeg', 'image/png', WEBP]);

export interface OptimizedVariant {
  width: number;
  height: number;
  bytes: number;
  savingsPercent: number;
}

export interface ImageReview {
  originalBytes: number;
  thumbnail: OptimizedVariant;
  detail: OptimizedVariant;
  thumbnailUrl: string;
  detailUrl: string;
  dispose(): void;
  confirm(): { thumbnail: Blob; detail: Blob };
}

async function encode(
  image: HTMLImageElement,
  limit: number,
  maxSide: number,
  originalBytes: number,
): Promise<OptimizedVariant & { blob: Blob }> {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) throw new Error('O navegador não conseguiu preparar a foto.');
  let size = Math.min(maxSide, Math.max(image.naturalWidth, image.naturalHeight));
  const longestSide = Math.max(image.naturalWidth, image.naturalHeight);

  try {
    for (let attempt = 0; attempt < 12; attempt++) {
      canvas.width = Math.max(1, Math.round(image.naturalWidth * size / longestSide));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * size / longestSide));
      context.imageSmoothingQuality = 'high';
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.88, 0.80, 0.72]) {
        const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, WEBP, quality));
        if (!blob || blob.type !== WEBP) throw new Error('Este navegador não consegue gerar WebP.');
        if (blob.size <= limit) {
          return {
            blob, width: canvas.width, height: canvas.height, bytes: blob.size,
            savingsPercent: 100 * (1 - blob.size / originalBytes),
          };
        }
      }
      const next = Math.max(Math.min(longestSide, 160), Math.floor(size * 0.82));
      if (next >= size) break;
      size = next;
    }
    throw new Error('A foto não ficou dentro do limite WebP. Selecione outra imagem.');
  } finally {
    canvas.width = canvas.height = 0;
  }
}

// Call on file selection. Render the review locally and call confirm only from the
// authenticated administrator's explicit confirmation action.
export async function prepareImageReview(file: File): Promise<ImageReview> {
  if (!ACCEPTED.has(file.type) || !file.size || file.size > 35 * KIB * KIB) {
    throw new Error('Selecione uma foto JPG, PNG ou WebP de até 35 MiB.');
  }
  const image = new Image();
  const inputUrl = URL.createObjectURL(file);
  try {
    image.src = inputUrl;
    await image.decode().catch(() => { throw new Error('O navegador não conseguiu ler a fotografia.'); });
    if (!image.naturalWidth || !image.naturalHeight || image.naturalWidth * image.naturalHeight > 50_000_000) {
      throw new Error('A foto deve ter até 50 megapixels.');
    }
    const { blob: thumbnailBlob, ...thumbnail } = await encode(image, 60 * KIB, 480, file.size);
    const { blob: detailBlob, ...detail } = await encode(image, 300 * KIB, 1600, file.size);
    const thumbnailUrl = URL.createObjectURL(thumbnailBlob);
    const detailUrl = URL.createObjectURL(detailBlob);
    let outputs: ReturnType<ImageReview['confirm']> | undefined = {
      thumbnail: thumbnailBlob, detail: detailBlob,
    };
    return {
      originalBytes: file.size, thumbnail, detail, thumbnailUrl, detailUrl,
      dispose() {
        URL.revokeObjectURL(thumbnailUrl);
        URL.revokeObjectURL(detailUrl);
        outputs = undefined;
      },
      confirm() {
        if (!outputs) throw new Error('A prévia já foi descartada. Selecione a foto novamente.');
        return outputs;
      },
    };
  } finally {
    image.removeAttribute('src');
    URL.revokeObjectURL(inputUrl);
  }
}
