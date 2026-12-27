import { prepareImageReview } from '../src/admin/imageOptimization';

export async function preparePhoto(file: File, progress: (message: string) => void) {
  let worker: Worker | undefined;
  const failure = 'Não foi possível converter a foto. Tente novamente ou escolha outra imagem.';
  try {
    return await prepareImageReview(file, (pixels, quality) => {
      progress('Convertendo a foto neste dispositivo…');
      const encoder = worker ??= new Worker(new URL('./webp.worker.ts', import.meta.url), {type:'module'});
      let timer: ReturnType<typeof setTimeout> | undefined;
      return new Promise<Blob>((resolve, reject) => {
        const fail = () => reject(new Error(failure));
        timer = setTimeout(fail, 30000);
        encoder.onerror = encoder.onmessageerror = fail;
        encoder.onmessage = ({data}) => {
          if (data instanceof Blob && data.size && data.type === 'image/webp') resolve(data);
          else fail();
        };
        const {data, width, height} = pixels;
        try {
          encoder.postMessage({rgba:data.buffer, width, height, quality}, [data.buffer]);
        } catch { fail(); }
      }).finally(() => clearTimeout(timer));
    }, progress);
  } finally {
    worker?.terminate();
  }
}
