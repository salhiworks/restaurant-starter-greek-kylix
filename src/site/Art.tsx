// The two kinds of picture on this website: photographs, and the painted figures.
import type { CSSProperties } from 'react';
import { FIGURES, type FigureKey } from '../lib/figures';
import { imageUrl, picture } from '../lib/images';

export function Photo({ path, w, alt = '', sizes, eager, first, className }: { path: string; w?: number; alt?: string; sizes: string; eager?: boolean; first?: boolean; className?: string }) {
  const p = picture({ path, w });
  if (!p?.src) return null;
  return (
    <picture className={className}>
      {p.avifSrcSet && <source type="image/avif" srcSet={p.avifSrcSet} sizes={sizes} />}
      <img src={p.src} srcSet={p.srcSet} sizes={sizes} alt={alt} loading={eager || first ? 'eager' : 'lazy'} decoding={first ? 'sync' : 'async'} fetchPriority={first ? 'high' : undefined} draggable={false} />
    </picture>
  );
}

/**
 * One figure standing on the line it is placed on. On clay it is the painting itself. On black it is the
 * same drawing the other way round, clay with black lines, as the painters did it a generation later: the
 * drawing is a mask, so it takes whatever clay the owner chose.
 */
export function Figure({ name, on = 'clay', sizes, className, eager }: { name: FigureKey; on?: 'clay' | 'black'; sizes: string; className?: string; eager?: boolean }) {
  const f = FIGURES[name];
  const style = { '--fw': f.w, '--fh': f.h, '--foot': f.foot, ...(on === 'black' ? { '--mask': `url("${imageUrl(f.mask)}")` } : {}) } as CSSProperties;
  return (
    <span className={`fig fig--${on}${className ? ` ${className}` : ''}`} style={style} aria-hidden="true">
      {on === 'clay' ? <Photo path={f.path} sizes={sizes} eager={eager} /> : <i />}
    </span>
  );
}
