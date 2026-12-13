import { useId, useRef } from 'react';
import { Camera, Image as ImageIcon } from 'lucide-react';

export function PhotoPicker({disabled, onPick}: {disabled: boolean; onPick: (file: File) => void}) {
  const help = useId();
  const gallery = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const receive = (input: HTMLInputElement) => {
    const file = input.files?.[0];
    input.value = '';
    if (file) onPick(file);
  };

  return <div>
    <p id={help}>Selecione um JPG, PNG ou WebP. A compressão acontece no aparelho.</p>
    <div className="form-actions">
      <button type="button" className="button secondary" disabled={disabled} aria-describedby={help} onClick={() => gallery.current?.click()}><ImageIcon size={17}/> Escolher foto</button>
      <button type="button" className="button secondary camera-picker" disabled={disabled} aria-describedby={help} onClick={() => camera.current?.click()}><Camera size={17}/> Tirar foto</button>
    </div>
    <input hidden ref={gallery} type="file" accept="image/jpeg,image/png,image/webp" disabled={disabled} onChange={e => receive(e.currentTarget)}/>
    <input hidden ref={camera} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" disabled={disabled} onChange={e => receive(e.currentTarget)}/>
  </div>;
}
