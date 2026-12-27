const KIB = 1024;
const WEBP = 'image/webp';
export const IMAGE_LIMITS = {thumbnail: 60 * KIB, detail: 300 * KIB};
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

// Accept a single still image and an optional browser-generated color profile.
function stillWebPProfile(buffer: ArrayBuffer): Uint8Array | null {
  const data = new DataView(buffer);
  if (data.byteLength < 26 || data.getUint32(0) !== 0x52494646 ||
      data.getUint32(4, true) + 8 !== data.byteLength || data.getUint32(8) !== 0x57454250) return null;

  let offset = 12;
  let profile = new Uint8Array(buffer, 0, 0);
  if (data.getUint32(offset) === 0x56503858) {
    if (data.byteLength < 48 || data.getUint32(16, true) !== 10 ||
        data.getUint32(20) !== 0x20000000 || data.getUint32(30) !== 0x49434350) return null;
    const length = data.getUint32(34, true);
    offset = 38 + length + length % 2;
    if (!length || offset + 8 > data.byteLength || (length % 2 && data.getUint8(offset - 1) !== 0)) return null;
    profile = new Uint8Array(buffer, 38, length);
  }
  const chunk = data.getUint32(offset);
  const length = data.getUint32(offset + 4, true);
  if (!length || (chunk !== 0x56503820 && chunk !== 0x5650384c) ||
      offset + 8 + length + length % 2 !== data.byteLength ||
      (length % 2 && data.getUint8(data.byteLength - 1) !== 0)) return null;
  return profile;
}

async function canReuseProfile(profile: Uint8Array, encoded: Blob) {
  if (!profile.length) return true;
  const browserProfile = stillWebPProfile(await encoded.arrayBuffer());
  return browserProfile?.length === profile.length && profile.every((byte, i) => byte === browserProfile[i]);
}

type Encoder = (context: CanvasRenderingContext2D, quality: number) => Promise<Blob>;

async function encode(
  image: HTMLImageElement,
  limit: number,
  maxSide: number,
  originalBytes: number,
  convert: Encoder,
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
        const blob = await convert(context, quality);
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
export async function prepareImageReview(
  file: File,
  fallback?: (pixels: ImageData, quality: number) => Promise<Blob>,
  progress?: (message: string) => void,
): Promise<ImageReview> {
  let useFallback = false;
  const convert: Encoder = async (context, quality) => {
    const {canvas} = context;
    if (!useFallback) {
      const native = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, WEBP, quality))
        .catch(() => null);
      if (native?.type === WEBP && native.size) return native;
      useFallback = true;
    }
    if (!fallback) throw new Error('Este navegador não consegue gerar WebP.');
    return fallback(context.getImageData(0, 0, canvas.width, canvas.height), quality);
  };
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
    const inputProfile = file.type === WEBP && file.size <= IMAGE_LIMITS.detail
      ? stillWebPProfile(await file.arrayBuffer()) : null;
    const optimize = async (limit: number, maxSide: number) => {
      const encoded = await encode(image, limit, maxSide, file.size, convert);
      if (inputProfile && file.size < encoded.bytes && file.size <= limit &&
          image.naturalWidth === encoded.width && image.naturalHeight === encoded.height &&
          await canReuseProfile(inputProfile, encoded.blob)) {
        return {...encoded, blob: file.slice(0, file.size, WEBP), bytes: file.size, savingsPercent: 0};
      }
      return encoded;
    };
    progress?.('Preparando a miniatura…');
    const { blob: thumbnailBlob, ...thumbnail } = await optimize(IMAGE_LIMITS.thumbnail, 480);
    progress?.('Preparando a foto principal…');
    const { blob: detailBlob, ...detail } = await optimize(IMAGE_LIMITS.detail, 1600);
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
