// The frieze: the figures standing around the belly of a pot. It is drawn as the pot would show it, on a
// curve: a figure is full width in front of you and narrows as it goes round the side, and the glaze catches
// the light at the same place while the figures pass under it. The pot turns slowly by itself and with the
// page; it can be stopped, turned by hand, or turned with the arrows. With reduced motion it stands still.
// WebGL draws it; without WebGL the same pictures stand in a flat row that moves the same way.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { MenuItem } from '@profitstudio/restaurant-engine';
import { FIGURES, SHOWS, type FigureKey } from '../lib/figures';
import { price } from '../lib/format';
import { fromPrice } from '../lib/dishes';
import { Photo } from './Art';
import { calm } from './ui';

export interface Stop { figure: FigureKey; item: MenuItem | null }
const GAP = 0.13; // between two figures, as a share of the frieze's height
const DRIFT = 0.03; // frieze heights a second: about a minute to go by one whole screen

const VERT = `#version 300 es
in vec2 p; uniform vec4 box; uniform vec2 view; out vec2 px;
void main(){ px = box.xy + p*box.zw; vec2 c = px/view*2.-1.; gl_Position = vec4(c.x,-c.y,0,1); }`;
// px is on the screen; the inverse of the curve finds the place on the drawing.
const FRAG = `#version 300 es
precision highp float; in vec2 px; uniform sampler2D art; uniform vec2 view; uniform float R; uniform vec4 at; out vec4 o;
void main(){
  float x = (px.x-view.x*.5)/R; if(abs(x)>=1.) discard;
  float s = asin(x)*R; vec2 uv = vec2((s-at.x)/at.z, (px.y-at.y)/at.w);
  if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.) discard;
  vec4 c = texture(art, uv);
  float slip = c.a*(1.-smoothstep(.05,.28,max(c.r,max(c.g,c.b))));
  float t = px.x/view.x;
  float shine = .20*exp(-pow((t-.23)/.055,2.)) + .07*exp(-pow((t-.31)/.018,2.)) + .08*exp(-pow((t-.86)/.05,2.));
  shine *= .75+.25*sin(px.y/view.y*3.1);
  o = vec4(c.rgb + slip*shine*vec3(.80,.86,.78), c.a);
}`;

type GL = { gl: WebGL2RenderingContext; prog: WebGLProgram; tex: Map<string, WebGLTexture>; u: Record<string, WebGLUniformLocation | null> };
function start(canvas: HTMLCanvasElement): GL | null {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram()!; gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return { gl, prog, tex: new Map(), u: Object.fromEntries(['box', 'view', 'R', 'at'].map((n) => [n, gl.getUniformLocation(prog, n)])) };
}

export function Pot({ stops, currency, onPick }: { stops: Stop[]; currency: string | undefined; onPick(item: MenuItem): void }) {
  const band = useRef<HTMLDivElement>(null); const canvas = useRef<HTMLCanvasElement>(null);
  const names = useRef<HTMLUListElement>(null); const flat = useRef<HTMLDivElement>(null);
  const [still, setStill] = useState(calm); // stopped by the visitor, or by their system setting
  const [drawn, setDrawn] = useState(false); const [all, setAll] = useState(false);
  // Where each figure stands along the frieze, in frieze heights, and how long one turn is.
  const ring = useMemo(() => { let x = 0; const at = stops.map((s) => { const w = FIGURES[s.figure].w; const c = x + w / 2; x += w + GAP; return c; }); return { at, len: Math.max(x, 0.01) }; }, [stops]);
  const m = useRef({ pos: 0, to: 0, vel: 0, W: 0, H: 1, R: 1, dpr: 1, seen: true, hold: false, still: false, raf: 0, last: 0, scroll: 0, set: false }).current;
  const g = useRef<GL | null>(null);
  m.still = still;

  const draw = useCallback(() => {
    const { W, H, R, pos } = m; const s = g.current; const { at, len } = ring;
    const away = (c: number) => { const d = (((c - pos) % len) + len) % len; return d > len / 2 ? d - len : d; };
    const edge = Math.asin(Math.min(0.999, W / 2 / R)) * R; // how far along the curve the window can see
    if (s) { const { gl } = s; gl.viewport(0, 0, canvas.current!.width, canvas.current!.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(s.u.view!, W, H); gl.uniform1f(s.u.R!, R); }
    const li = names.current?.children; const im = flat.current?.children;
    stops.forEach((st, i) => {
      const f = FIGURES[st.figure]; const c = away(at[i]!) * H; const w = f.w * H; const h = f.h * H; const top = H - h - f.foot * H;
      if (s && s.tex.has(st.figure)) {
        // A figure at the seam of a short ring can show on both sides.
        for (const k of [c, c - len * H, c + len * H]) {
          const l = Math.max(k - w / 2, -edge); const r = Math.min(k + w / 2, edge); if (r <= l) continue;
          const x0 = R * Math.sin(l / R) + W / 2; const x1 = R * Math.sin(r / R) + W / 2;
          s.gl.bindTexture(s.gl.TEXTURE_2D, s.tex.get(st.figure)!); s.gl.uniform4f(s.u.box!, x0, top, x1 - x0, h); s.gl.uniform4f(s.u.at!, k - w / 2, top, w, h);
          s.gl.drawArrays(s.gl.TRIANGLE_STRIP, 0, 4);
        }
      }
      if (im?.[i]) (im[i] as HTMLElement).style.transform = `translate3d(${W / 2 + c - w / 2}px,0,0)`;
      const n = li?.[i] as HTMLElement | undefined;
      if (n) { const inside = Math.abs(c) < edge * 0.93; const x = inside ? R * Math.sin(c / R) : Math.sign(c) * W; n.style.transform = `translate3d(${W / 2 + x}px,0,0)`; n.style.opacity = inside ? '1' : '0'; n.style.pointerEvents = inside ? '' : 'none'; }
    });
  }, [m, ring, stops]);

  const tick = useCallback((now: number) => {
    // A frame's own time can lie before the moment it was asked for (a busy page); time never runs backwards here.
    const dt = Math.max(0, Math.min(0.05, (now - m.last) / 1000)); m.last = now;
    if (!m.still && !m.hold) m.to += DRIFT * dt;
    m.to += m.vel * dt; m.vel *= Math.exp(-3 * dt);
    const gap = m.to - m.pos; m.pos += gap * (1 - Math.exp(-7 * dt));
    draw();
    const moving = Math.abs(gap) > 0.0004 || Math.abs(m.vel) > 0.004 || (!m.still && !m.hold);
    m.raf = moving && m.seen ? requestAnimationFrame(tick) : 0;
  }, [draw, m]);
  const wake = useCallback(() => { if (!m.raf && m.seen) { m.last = performance.now(); m.raf = requestAnimationFrame(tick); } }, [m, tick]);

  useLayoutEffect(() => {
    const el = band.current; if (!el) return;
    const size = () => {
      m.W = el.clientWidth; m.H = el.clientHeight || 1; m.dpr = Math.min(2, window.devicePixelRatio || 1);
      // The side of the pot turns away faster on a wide window than on a phone, where one figure fills it.
      // At first the first figure faces you; a wide window has room for the second beside it.
      if (!m.set && m.H > 1 && ring.at.length) { m.set = true; m.pos = m.to = m.W > 900 && ring.at[1] ? (ring.at[0]! + ring.at[1]) / 2 : ring.at[0]!; }
      m.R = m.W / 2 / Math.sin((m.W > 900 ? 60 : 44) * Math.PI / 180);
      const c = canvas.current; if (c) { c.width = Math.round(m.W * m.dpr); c.height = Math.round(m.H * m.dpr); }
      draw();
    };
    size(); const o = new ResizeObserver(size); o.observe(el); return () => o.disconnect();
  }, [draw, m, ring]);

  useEffect(() => {
    const c = canvas.current; if (!c) return;
    try { g.current ??= start(c); } catch { g.current = null; }
    const lost = (e: Event) => { e.preventDefault(); g.current = null; setDrawn(false); };
    c.addEventListener('webglcontextlost', lost);
    // The figures in front are fetched first; the ones round the back follow once the page has settled.
    const t = window.setTimeout(() => setAll(true), 900);
    return () => { c.removeEventListener('webglcontextlost', lost); window.clearTimeout(t); };
  }, []);
  const glaze = useCallback((figure: FigureKey, img: HTMLImageElement) => {
    const s = g.current; if (!s || s.tex.has(figure) || !img.naturalWidth) return;
    const { gl } = s; const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); } catch { return; }
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    s.tex.set(figure, t); setDrawn(true); draw();
  }, [draw]);
  // Pictures that finished before React listened (a cached page) are taken up here.
  useEffect(() => { flat.current?.querySelectorAll('img').forEach((img) => { const f = img.closest<HTMLElement>('[data-figure]')?.dataset.figure as FigureKey; if (img.complete && f) glaze(f, img); }); }, [glaze, all, stops]);

  useEffect(() => {
    const el = band.current; if (!el) return;
    m.scroll = window.scrollY;
    const io = new IntersectionObserver(([e]) => { m.seen = !!e?.isIntersecting; if (m.seen) wake(); });
    io.observe(el);
    const onScroll = () => { const d = window.scrollY - m.scroll; m.scroll = window.scrollY; if (!m.still && m.seen && Math.abs(d) < 600) { m.to += (d / m.H) * 0.45; wake(); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)'); const onCalm = () => { if (mq.matches) setStill(true); }; mq.addEventListener('change', onCalm);
    wake();
    return () => { io.disconnect(); window.removeEventListener('scroll', onScroll); mq.removeEventListener('change', onCalm); cancelAnimationFrame(m.raf); m.raf = 0; };
  }, [m, wake]);
  useEffect(() => { draw(); if (!still) wake(); }, [still, wake, draw]);

  /** Brings a figure to the front by the shorter way round. */
  const face = useCallback((i: number) => {
    const d = (((ring.at[i]! - m.to) % ring.len) + ring.len) % ring.len; m.to += d > ring.len / 2 ? d - ring.len : d; m.vel = 0;
    if (calm()) { m.pos = m.to; draw(); } else wake();
  }, [draw, m, ring, wake]);
  const turn = (by: 1 | -1) => {
    const d = (i: number) => { const x = (((ring.at[i]! - m.to) * by) % ring.len + ring.len) % ring.len; return x < 0.15 || x > ring.len - 0.02 ? Infinity : x; };
    let best = 0; stops.forEach((_, i) => { if (d(i) < d(best)) best = i; }); face(best);
  };

  const drag = useRef<{ x: number; y: number; from: number; t: number; lx: number; moved: boolean } | null>(null);
  const down = (e: React.PointerEvent) => { if (e.button) return; drag.current = { x: e.clientX, y: e.clientY, from: m.to, t: e.timeStamp, lx: e.clientX, moved: false }; m.vel = 0; };
  const move = (e: React.PointerEvent) => {
    const d = drag.current; if (!d) return; const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 6) { d.moved = true; band.current?.setPointerCapture(e.pointerId); }
    if (!d.moved) return;
    const dt = Math.max(1, e.timeStamp - d.t); m.vel = -((e.clientX - d.lx) / m.H) / (dt / 1000) * 0.5; d.t = e.timeStamp; d.lx = e.clientX;
    m.to = d.from - dx / m.H; m.pos = m.to; draw();
  };
  const up = (e: React.PointerEvent) => {
    const d = drag.current; drag.current = null; if (!d) return;
    if (d.moved) { m.vel = calm() || e.timeStamp - d.t > 90 ? 0 : Math.max(-2.5, Math.min(2.5, m.vel)); wake(); return; }
    // A press on a figure is a press on its name.
    const x = (e.clientX - band.current!.getBoundingClientRect().left - m.W / 2) / m.R; if (Math.abs(x) >= 1) return;
    const s = Math.asin(x) * m.R / m.H + m.pos;
    const i = stops.findIndex((st, k) => { const a = (((s - ring.at[k]!) % ring.len) + ring.len) % ring.len; return Math.min(a, ring.len - a) < FIGURES[st.figure].w / 2; });
    const it = stops[i]?.item; if (it?.available) onPick(it);
  };

  const holding = { onMouseEnter: () => { m.hold = true; }, onMouseLeave: () => { m.hold = false; wake(); } };
  const label = `Painted around the pot: ${stops.map((s) => SHOWS[s.figure]).join('; ')}.`;
  return (
    <section className="pot" data-drawn={drawn || undefined} aria-label="The frieze">
      <div ref={band} className="pot-band" role="img" aria-label={label} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; }}>
        <div ref={flat} className="pot-flat">
          {stops.map((s, i) => {
            const f = FIGURES[s.figure]; const near = i < 3 || i >= stops.length - 2;
            return <div key={`${s.figure}-${i}`} data-figure={s.figure} style={{ '--fw': f.w, '--fh': f.h, '--foot': f.foot } as React.CSSProperties} onLoadCapture={(e) => glaze(s.figure, e.target as HTMLImageElement)}>{(near || all) && <Photo path={f.path} sizes="(max-width: 700px) 480px, 700px" eager first={i === 0} />}</div>;
          })}
        </div>
        <canvas ref={canvas} aria-hidden="true" />
      </div>
      <div className="pot-ground" aria-hidden="true" />
      <div className="pot-names" {...holding}>
        <ul ref={names}>
          {stops.map((s, i) => {
            const p = s.item && fromPrice(s.item);
            return (
              <li key={`${s.figure}-${i}`}>
                {s.item && currency && (
                  <button type="button" onClick={() => onPick(s.item!)} disabled={!s.item.available} onFocus={(e) => { m.hold = true; if (e.currentTarget.matches(':focus-visible')) face(i); }} onBlur={() => { m.hold = false; wake(); }}>
                    <span className="pot-name">{s.item.name}</span>
                    <span className="pot-price">{s.item.available ? (p?.amount != null ? price(p.amount, currency) : '') : 'Sold out today'}</span>
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        <div className="pot-turn" role="group" aria-label="Turn the pot">
          <button type="button" aria-label="Turn left" onClick={() => turn(-1)}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4 6 10l6.5 6" /></svg></button>
          <button type="button" aria-label={still ? 'Let the pot turn' : 'Stop the pot'} onClick={() => setStill((v) => !v)}><svg viewBox="0 0 20 20" aria-hidden="true">{still ? <path d="M6.5 4.2v11.6L15.5 10z" className="solid" /> : <path d="M6.5 4v12M13.5 4v12" />}</svg></button>
          <button type="button" aria-label="Turn right" onClick={() => turn(1)}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7.5 4 14 10l-6.5 6" /></svg></button>
        </div>
      </div>
    </section>
  );
}
