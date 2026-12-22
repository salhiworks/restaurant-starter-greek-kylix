// A headline in the manner the Greeks called stoichedon: every letter in a square of its own, in line with
// the letters above and below it. The number of columns is whatever makes the letters largest in the room
// there is, and words are never cut.
import { useLayoutEffect, useMemo, useRef, useState } from 'react';

function rowsFor(words: string[], cols: number): string[] {
  const rows: string[] = []; let row = '';
  for (const w of words) { if (row && row.length + 1 + w.length > cols) { rows.push(row); row = w; } else row = row ? `${row} ${w}` : w; }
  return row ? [...rows, row] : rows;
}
export function setInSquares(text: string, width: number, height: number) {
  const words = text.toUpperCase().split(/\s+/).filter(Boolean);
  const longest = Math.max(1, ...words.map((w) => w.length));
  let best = { cols: longest, rows: rowsFor(words, longest), cell: 0 };
  for (let cols = longest; cols <= Math.max(longest, 26); cols++) {
    const rows = rowsFor(words, cols); const used = Math.max(...rows.map((r) => r.length));
    const cell = Math.min(width / used, height / rows.length);
    if (cell > best.cell + 0.5) best = { cols: used, rows, cell };
  }
  return best;
}

export function Inscription({ text, as: Tag = 'h1', id, className }: { text: string; as?: 'h1' | 'h2'; id?: string; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState({ w: 1280, h: 280 });
  useLayoutEffect(() => {
    const el = box.current; if (!el) return;
    const read = () => { const w = el.clientWidth; const h = el.clientHeight || 280; setRoom((r) => (r.w === w && r.h === h ? r : { w, h })); };
    read(); const o = new ResizeObserver(read); o.observe(el); return () => o.disconnect();
  }, []);
  const set = useMemo(() => setInSquares(text, room.w, room.h), [text, room]);
  return (
    <Tag id={id} className={`inscription${className ? ` ${className}` : ''}`} tabIndex={id ? -1 : undefined}>
      <span className="sr-only">{text}</span>
      <span ref={box} className="insc-box" aria-hidden="true">
        <span className="insc" style={{ '--cols': set.cols, '--rows': set.rows.length, '--cell': `${set.cell}px` } as React.CSSProperties}>
          {set.rows.map((r, y) => [...r].map((ch, x) => ch !== ' ' && <b key={`${y}-${x}`} style={{ gridColumn: x + 1, gridRow: y + 1 }}>{ch}</b>))}
        </span>
      </span>
    </Tag>
  );
}
