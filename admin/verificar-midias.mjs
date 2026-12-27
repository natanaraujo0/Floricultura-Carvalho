import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {basename} from 'node:path';

function webpSize(bytes) {
  if (bytes.length < 26 || bytes.toString('ascii',0,4) !== 'RIFF' ||
      bytes.toString('ascii',8,12) !== 'WEBP' || bytes.readUInt32LE(4)+8 !== bytes.length) {
    throw new Error('Cabeçalho ou tamanho RIFF inválido.');
  }
  let frame, extended;
  for (let at=12; at<bytes.length;) {
    if (at+8>bytes.length) throw new Error('Chunk WebP incompleto.');
    const name=bytes.toString('ascii',at,at+4), size=bytes.readUInt32LE(at+4), p=at+8;
    const next=p+size+(size%2);
    if (next>bytes.length || (size%2 && bytes[next-1]!==0)) throw new Error('Chunk WebP inválido.');
    if (name==='VP8X') {
      if (at!==12 || size!==10 || (bytes[p]&2)) throw new Error('WebP estendido inválido ou animado.');
      extended=[1+bytes.readUIntLE(p+4,3),1+bytes.readUIntLE(p+7,3)];
    } else if (name==='VP8 ' || name==='VP8L') {
      if (frame) throw new Error('O arquivo contém mais de um quadro.');
      if (name==='VP8 ') {
        if (size<10 || (bytes[p]&1) || bytes.readUIntBE(p+3,3)!==0x9d012a) throw new Error('Quadro VP8 inválido.');
        frame=[bytes.readUInt16LE(p+6)&0x3fff,bytes.readUInt16LE(p+8)&0x3fff];
      } else {
        if (size<5 || bytes[p]!==0x2f) throw new Error('Quadro VP8L inválido.');
        const header=bytes.readUInt32LE(p+1);
        if (header>>>29) throw new Error('Versão VP8L inválida.');
        frame=[1+(header&0x3fff),1+((header>>>14)&0x3fff)];
      }
    } else if (!['ICCP','ALPH'].includes(name)) {
      throw new Error('Chunk WebP não aceito: '+name);
    }
    at=next;
  }
  if (!frame?.every(x=>x>0) || (extended && frame.some((x,i)=>x!==extended[i]))) {
    throw new Error('Dimensões WebP inconsistentes.');
  }
  return frame;
}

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
