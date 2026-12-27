import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {basename} from 'node:path';

import {webpSize} from '../server/webp-size.mjs';

function verify(path,limit,maxSide) {
  const bytes=readFileSync(path);
  const hash=createHash('sha256').update(bytes).digest('hex');
  if (basename(path)!==hash+'.webp') throw new Error('O nome do arquivo deve ser seu SHA-256.');
  if (bytes.length>limit) throw new Error('O arquivo excede o limite de bytes.');
  const dimensions=webpSize(bytes);
  if (Math.max(...dimensions)>maxSide) throw new Error('O arquivo excede o limite de dimensões.');
  return {hash,bytes:bytes.length,dimensions};
}

try {
  const [thumbnail,main,mode,...extra]=process.argv.slice(2);
  const local = /^--verificar-local=(http:\/\/127\.0\.0\.1:\d{1,5})$/.exec(mode ?? '')?.[1];
  if (!thumbnail||!main||extra.length||(mode && !local && mode!=='--verificar-publicado')) throw new Error('Uso: node admin/verificar-midias.mjs <miniatura.webp> <principal.webp> [--verificar-local=http://127.0.0.1:PORTA | --verificar-publicado]');
  const base = local ?? 'https://floriculturacarvalho.com.br';
  const t=verify(thumbnail,61440,480);
  const m=verify(main,307200,1600);
  if (mode) {
    for (const item of [t,m]) {
      const remote=await fetch(base+'/assets/catalog/'+item.hash+'.webp',
        {redirect:'error',signal:AbortSignal.timeout(10000)});
      const cache=remote.headers.get('cache-control') ?? '';
      if (!remote.ok || remote.headers.get('content-type')?.split(';')[0] !== 'image/webp' ||
          !/(?:^|[, ]+)max-age=2592000(?:$|[, ]+)/i.test(cache) || !/\bimmutable\b/i.test(cache)) {
        throw new Error('A variante não está publicada com WebP e cache de 30 dias.');
      }
      const reader=remote.body?.getReader();
      if (!reader) throw new Error('Sem conteúdo publicado.');
      const digest=createHash('sha256');
      let total=0;
      for (;;) {
        const {done,value}=await reader.read();
        if (done) break;
        total+=value.length;
        if (total>item.bytes) { await reader.cancel(); throw new Error('Tamanho publicado divergente.'); }
        digest.update(value);
      }
      if (total!==item.bytes || digest.digest('hex')!==item.hash) throw new Error('SHA-256 publicado divergente.');
    }
  }
  console.log(JSON.stringify({
    miniatura:t.hash,principal:m.hash,miniatura_bytes:t.bytes,principal_bytes:m.bytes,
  }));
} catch(error) {
  console.error(error.message);
  process.exitCode=1;
}
