export function webpSize(bytes) {
  if (bytes.length < 26 || bytes.toString('latin1',0,4) !== 'RIFF' ||
      bytes.toString('latin1',8,12) !== 'WEBP' || bytes.readUInt32LE(4)+8 !== bytes.length) {
    throw new Error('Cabeçalho ou tamanho RIFF inválido.');
  }
  let frame, extended;
  for (let at=12; at<bytes.length;) {
    if (at+8>bytes.length) throw new Error('Chunk WebP incompleto.');
    const name=bytes.toString('latin1',at,at+4), size=bytes.readUInt32LE(at+4), p=at+8;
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
