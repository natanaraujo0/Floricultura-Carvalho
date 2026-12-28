import { useEffect, useRef, useState } from 'react';
import { productThumbnail } from './ProductThumbnail';
import { thumbnailPath } from './productPhoto';

type Photo = {id: string; principal: string; miniatura?: string};

export function galleryImage(photo?: Photo, main = false) {
  const path = (!main && thumbnailPath(photo?.miniatura)) || thumbnailPath(photo?.principal) || thumbnailPath(photo?.miniatura);
  return productThumbnail({imagem_miniatura:path, imagem_url:null});
}

function PhotoOption({photo, number, active, busy, choose}: {
  photo: Photo; number: number; active: boolean; busy: boolean; choose(): void;
}) {
  const [failed, setFailed] = useState<string>();
  const thumb = galleryImage(photo);
  const main = galleryImage(photo, true);
  const src = failed ? (failed === main ? undefined : main) : thumb;
  return <button type="button" aria-pressed={active} disabled={busy || !src} onClick={choose}>
    {src && <img src={src} alt="" loading="lazy" onError={() => setFailed(src)}/>}
    <span>{!src ? 'Foto indisponível' : active ? 'Selecionada' : 'Foto ' + number}</span>
  </button>;
}

export function PhotoGallery({photos, selected, busy, onChoose}: {
  photos?: Photo[]; selected?: string; busy: boolean; onChoose(id: string): void;
}) {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (open) toggle.current?.scrollIntoView({block:'center'});
  }, [open]);
  return <>
    <button type="button" className="button secondary gallery-toggle" ref={toggle}
      aria-expanded={open} aria-controls="approved-photos" onClick={() => setOpen(value => !value)}>
      {open ? 'Fechar galeria' : 'Escolher da galeria da loja'} ({photos?.length ?? 0})
    </button>
    <div id="approved-photos" hidden={!open}>
      {open && (!photos?.length ? <p role="status">Ainda não há fotos aprovadas. Escolha uma foto do dispositivo acima.</p> :
        <div className="photo-options">{photos.map((photo,index) =>
          <PhotoOption key={photo.id} photo={photo} number={index+1} active={selected === photo.id}
            busy={busy} choose={() => {
              onChoose(photo.id);
              setOpen(false);
              toggle.current?.focus({preventScroll:true});
            }}/>
        )}</div>)}
    </div>
  </>;
}
