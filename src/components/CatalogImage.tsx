import { staticProductPhoto } from '../data/staticProductPhoto';
import { useEffect, useRef, useState, type ImgHTMLAttributes } from 'react';

const placeholder = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="#FAF8F5"/><g fill="none" stroke="#8A6838" stroke-width="3"><path d="M100 164V95m0 40q-25-28-44-15 12 23 44 22m0 3q25-30 44-16-12 22-44 23"/><path d="M100 104c-29-8-37-27-24-38 9-8 20-3 24 4 4-7 15-12 24-4 13 11 5 30-24 38Z"/></g></svg>');

let observer: IntersectionObserver | undefined;
const onApproach = new WeakMap<Element, () => void>();

function watchImage(element: HTMLImageElement, show: () => void) {
  if (typeof IntersectionObserver === 'undefined') {
    show();
    return;
  }
  observer ??= new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer?.unobserve(entry.target);
      const callback = onApproach.get(entry.target);
      onApproach.delete(entry.target);
      callback?.();
    }
  }, { rootMargin: '180px 0px' });
  onApproach.set(element, show);
  observer.observe(element);
  return () => {
    observer?.unobserve(element);
    onApproach.delete(element);
  };
}

interface Props extends ImgHTMLAttributes<HTMLImageElement> {
  original?: string;
}
export function CatalogImage({ src, original, loading, ...props }: Props) {
  const ref = useRef<HTMLImageElement>(null);
  const safeSource = staticProductPhoto(src) ? src : undefined;
  const safeOriginal = staticProductPhoto(original);
  const [nearViewport, setNearViewport] = useState(false);
  const lazy = loading === 'lazy';
  useEffect(() => {
    if (!lazy || !safeSource || nearViewport || !ref.current) return;
    return watchImage(ref.current, () => setNearViewport(true));
  }, [lazy, nearViewport, safeSource]);

  return <img
    {...props}
    ref={ref}
    loading={loading}
    src={safeSource && (!lazy || nearViewport) ? safeSource : placeholder}
    onError={({ currentTarget }) => {
      const next = safeOriginal && currentTarget.src !== safeOriginal ? safeOriginal : placeholder;
      if (currentTarget.getAttribute('src') === placeholder) return;
      if (currentTarget.getAttribute('src') !== next) currentTarget.src = next;
    }}
  />;
}
