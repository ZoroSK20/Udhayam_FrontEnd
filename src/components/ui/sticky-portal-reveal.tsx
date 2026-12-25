import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import './sticky-portal-reveal.css';

export type PortalPhoto = { src: string; alt: string };

type Props = {
  /** The wordmark. */
  word: string;
  /** Which letter's counter becomes the window (0 is the first). Defaults to the first closed round letter. */
  letter?: number;
  /** The photo seen through the counter (optional when renderBackdrop is provided). */
  image?: PortalPhoto;
  /** Optional custom backdrop (e.g. a live WebGL tunnel) rendered directly inside the letter counter. */
  renderBackdrop?: ReactNode;
  /** Shown over the backdrop once it fills the screen. */
  children?: ReactNode;
  /** How much page scroll the pinned portal takes, in screen heights. */
  length?: number;
  /** Fraction (0..1) of total scroll spent zooming through the letter counter (default 0.86). */
  zoomFraction?: number;
  /** Receives smooth normalized scroll progress (0..1) every frame without triggering React re-renders. */
  onProgress?: (p: number) => void;
  /** The ground around the wordmark (CSS color or variable). */
  ground?: string;
  /** The wordmark's color (CSS color or variable). */
  ink?: string;
  /** The wordmark's font weight. */
  weight?: number;
  /** Optional hint label shown near the bottom before scrolling. */
  hintLabel?: string;
  /** Pause motion toggle from parent page. */
  paused?: boolean;
  className?: string;
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Turns any CSS color, including a variable, into an rgb() string the canvas can paint. */
function resolveColour(value: string, within: HTMLElement, fallback: string): string {
  const probe = document.createElement('span');
  probe.style.cssText = 'position:absolute;width:0;height:0;visibility:hidden';
  probe.style.color = fallback;
  probe.style.color = value;
  within.appendChild(probe);
  const css = getComputedStyle(probe).color;
  probe.remove();
  const c = document.createElement('canvas');
  c.width = 1;
  c.height = 1;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) return fallback;
  g.fillStyle = fallback;
  g.fillStyle = css;
  g.fillRect(0, 0, 1, 1);
  const [r, gr, b] = g.getImageData(0, 0, 1, 1).data;
  return `rgb(${r}, ${gr}, ${b})`;
}

type WordCounter = {
  /** Center of the counter in logical wordmark canvas coordinates. */
  cx: number;
  cy: number;
  /** Safe inscribed radius around (cx, cy) that fits entirely inside the counter. */
  safeR: number;
  /** High-resolution exact closed counter cutout bitmap in wordmark canvas coordinates. */
  mask: HTMLCanvasElement | null;
  maskBox: { l: number; t: number; w: number; h: number };
};

type Mark = {
  font: string;
  size: number;
  letterSpacing: string;
  x: number;
  y: number;
  cx: number;
  cy: number;
  safeR: number;
  mask: HTMLCanvasElement | null;
  maskBox: { l: number; t: number; w: number; h: number };
};

/**
 * Finds the exact closed counter inside the `pick`-th letter by rendering the FULL wordmark
 * with identical font, weight, tracking, and kerning — guaranteeing 0px alignment offset
 * between the cutout mask and the white letter painted over it (fixes kerning/letterSpacing
 * slivers like the dark crescent inside lowercase "e").
 */
function findWordCounter(
  word: string,
  pick: number,
  family: string,
  weight: number,
  trackingRatio: number,
  targetX: number,
  targetY: number,
  targetSize: number,
  viewW: number,
  viewH: number,
): WordCounter {
  // Rasterize at a crisp supersampled scale (minimum 1x, up to 2x viewport width capped for speed).
  const ss = clamp(Math.min(2, 1600 / Math.max(1, viewW)), 1, 2);
  const W = Math.max(64, Math.round(viewW * ss));
  const H = Math.max(64, Math.round(viewH * ss));
  const fontSize = targetSize * ss;
  const letterSpacing = `${trackingRatio * fontSize}px`;
  const font = `${weight} ${fontSize}px ${family}`;

  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) {
    return {
      cx: viewW / 2,
      cy: viewH / 2,
      safeR: Math.min(viewW, viewH) * 0.08,
      mask: null,
      maskBox: { l: 0, t: 0, w: 0, h: 0 },
    };
  }

  g.font = font;
  g.letterSpacing = letterSpacing;
  const drawX = targetX * ss;
  const drawY = targetY * ss;
  g.fillStyle = 'rgb(255, 255, 255)';
  g.fillText(word, drawX, drawY);

  // Measure horizontal region where the chosen letter lives (used strictly as search bounds).
  const beforeW = pick > 0 ? g.measureText(word.slice(0, pick)).width : 0;
  const throughW = g.measureText(word.slice(0, pick + 1)).width;
  const padX = Math.max(8, (throughW - beforeW) * 0.14);
  const searchL = Math.max(0, Math.floor(drawX + beforeW - padX));
  const searchR = Math.min(W - 1, Math.ceil(drawX + throughW + padX));

  const chMetrics = g.measureText(word.slice(0, pick + 1));
  const topY = Math.max(0, Math.floor(drawY - chMetrics.actualBoundingBoxAscent - 4));
  const botY = Math.min(H - 1, Math.ceil(drawY + chMetrics.actualBoundingBoxDescent + 4));

  const { data } = g.getImageData(0, 0, W, H);
  // Treat only solid glyph ink as boundary (use lower threshold so anti-aliased inner fringe is part of ink wall).
  const isInk = (x: number, y: number) => data[(y * W + x) * 4 + 3] > 200;

  const visited = new Uint8Array(W * H);
  let bestPixels: number[] | null = null;
  let bestBox = { l: 0, t: 0, r: 0, b: 0 };

  const regionW = Math.max(1, searchR - searchL);
  const regionH = Math.max(1, botY - topY);

  // Sample grid across the chosen letter to discover every closed interior hole and pick the largest.
  for (let gy = 0.15; gy <= 0.85; gy += 0.05) {
    const sy = Math.round(topY + regionH * gy);
    for (let gx = 0.2; gx <= 0.8; gx += 0.06) {
      const sx = Math.round(searchL + regionW * gx);
      if (sx <= 0 || sx >= W - 1 || sy <= 0 || sy >= H - 1) continue;
      const startIdx = sy * W + sx;
      if (isInk(sx, sy) || visited[startIdx]) continue;

      const queue: number[] = [sx, sy];
      const pixels: number[] = [];
      let open = false;
      let cl = sx;
      let cr = sx;
      let ct = sy;
      let cb = sy;
      visited[startIdx] = 1;

      while (queue.length > 0) {
        const y = queue.pop()!;
        const x = queue.pop()!;
        if (x <= 0 || x >= W - 1 || y <= 0 || y >= H - 1) {
          open = true;
          continue;
        }
        pixels.push(x, y);
        if (x < cl) cl = x;
        if (x > cr) cr = x;
        if (y < ct) ct = y;
        if (y > cb) cb = y;

        const nexts = [
          [x + 1, y],
          [x - 1, y],
          [x, y + 1],
          [x, y - 1],
        ];
        for (const [nx, ny] of nexts) {
          const ni = ny * W + nx;
          if (!visited[ni] && !isInk(nx, ny)) {
            visited[ni] = 1;
            queue.push(nx, ny);
          }
        }
      }

      if (!open && (!bestPixels || pixels.length > bestPixels.length)) {
        bestPixels = pixels;
        bestBox = { l: cl, t: ct, r: cr, b: cb };
      }
    }
  }

  if (!bestPixels || bestPixels.length < 40) {
    const cx = (searchL + searchR) / (2 * ss);
    const cy = (topY + botY) / (2 * ss);
    return {
      cx,
      cy,
      safeR: Math.max(8, Math.min(regionW, regionH) / (4 * ss)),
      mask: null,
      maskBox: { l: 0, t: 0, w: 0, h: 0 },
    };
  }

  // Dilate generously into the thick white ink wall (never crossing outside the letter)
  // so destination-out removes 100% of the black ground inside the counter with zero edge sliver.
  const dilate = Math.max(4, Math.round(fontSize * 0.025));
  const pad = dilate + 2;
  const ml = Math.max(0, bestBox.l - pad);
  const mt = Math.max(0, bestBox.t - pad);
  const mr = Math.min(W - 1, bestBox.r + pad);
  const mb = Math.min(H - 1, bestBox.b + pad);
  const mw = mr - ml + 1;
  const mh = mb - mt + 1;

  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = mw;
  maskCanvas.height = mh;
  const mg = maskCanvas.getContext('2d');
  if (mg) {
    const img = mg.createImageData(mw, mh);
    const out = img.data;
    const d2 = dilate * dilate;
    for (let i = 0; i < bestPixels.length; i += 2) {
      const px = bestPixels[i] - ml;
      const py = bestPixels[i + 1] - mt;
      for (let dy = -dilate; dy <= dilate; dy++) {
        const yy = py + dy;
        if (yy < 0 || yy >= mh) continue;
        for (let dx = -dilate; dx <= dilate; dx++) {
          if (dx * dx + dy * dy > d2) continue;
          const xx = px + dx;
          if (xx < 0 || xx >= mw) continue;
          const idx = (yy * mw + xx) * 4;
          out[idx] = 255;
          out[idx + 1] = 255;
          out[idx + 2] = 255;
          out[idx + 3] = 255;
        }
      }
    }
    mg.putImageData(img, 0, 0);
  }

  const cxPx = (bestBox.l + bestBox.r) / 2;
  const cyPx = (bestBox.t + bestBox.b) / 2;
  const safePx = Math.max(
    8,
    Math.min(cxPx - bestBox.l, bestBox.r - cxPx, cyPx - bestBox.t, bestBox.b - cyPx) * 0.72,
  );

  return {
    cx: cxPx / ss,
    cy: cyPx / ss,
    safeR: safePx / ss,
    mask: maskCanvas,
    maskBox: {
      l: ml / ss,
      t: mt / ss,
      w: mw / ss,
      h: mh / ss,
    },
  };
}

/**
 * Big bold wordmark on a solid ground with a photo showing through one letter's counter.
 * Scrolling zooms into that counter until the photo fills the viewport, then reveals children.
 */
export function StickyPortalReveal({
  word,
  letter,
  image,
  renderBackdrop,
  children,
  length = 2.5,
  zoomFraction = 0.86,
  onProgress,
  ground = 'var(--color-countdown-bg)',
  ink = 'var(--color-pure-white)',
  weight = 700,
  hintLabel = 'Scroll',
  paused = false,
  className = '',
}: Props) {
  const host = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const photo = useRef<HTMLImageElement>(null);
  const backdropWrap = useRef<HTMLDivElement>(null);
  const hint = useRef<HTMLParagraphElement>(null);
  const onProgressRef = useRef(onProgress);
  onProgressRef.current = onProgress;
  const reduced = useReducedMotion();
  const isStatic = reduced || paused;
  const [arrived, setArrived] = useState(false);

  const defaultIdx = [...word].findIndex((ch) => 'oO0eaAbBdDpPqQR'.includes(ch));
  const pick = letter ?? Math.max(0, defaultIdx);

  useEffect(() => {
    const el = host.current;
    const cv = canvas.current;
    const imgEl = photo.current;
    const backEl = backdropWrap.current;
    const hintEl = hint.current;
    if (!el || !cv || !hintEl) return;

    const g = cv.getContext('2d');
    if (!g) return;

    const showBackdrop = () => {
      if (imgEl) imgEl.style.opacity = '1';
      if (backEl) backEl.style.opacity = '1';
    };

    if (isStatic) {
      showBackdrop();
      if (imgEl) imgEl.style.transform = 'none';
      hintEl.style.opacity = '0';
      onProgressRef.current?.(1);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, cv.width, cv.height);
      return;
    }

    let p = 0;
    let frame = 0;
    let running = false;
    let visible = false;
    let landed = false;
    let then = performance.now();
    let mark: Mark | null = null;
    let size = { w: 0, h: 0, dpr: 1 };
    let drawn = '';
    let k = 0;

    let risen = getComputedStyle(cv).animationName === 'none';
    const settle = () => {
      risen = true;
      drawn = '';
      draw(k);
    };
    cv.addEventListener('animationend', settle);
    const riseTimer = window.setTimeout(() => {
      if (!risen) settle();
    }, 1250);

    let colours = { ground: 'rgb(0, 0, 0)', ink: 'rgb(255, 255, 255)' };
    const recolour = () => {
      colours = {
        ground: resolveColour(ground, el, 'rgb(0, 0, 0)'),
        ink: resolveColour(ink, el, 'rgb(255, 255, 255)'),
      };
      drawn = '';
      draw(k);
    };

    const trackingRatio = -0.04;

    const measure = () => {
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      size = { w, h, dpr };

      const family = getComputedStyle(cv).fontFamily || 'sans-serif';
      g.font = `${weight} 100px ${family}`;
      g.letterSpacing = `${trackingRatio * 100}px`;
      const probe = g.measureText(word);
      const probeSpan = Math.max(1, probe.actualBoundingBoxRight + probe.actualBoundingBoxLeft);
      const fit = Math.min(((w * (w < 640 ? 0.9 : 0.86)) / probeSpan) * 100, h * 0.56);
      const font = `${weight} ${fit}px ${family}`;
      const letterSpacing = `${trackingRatio * fit}px`;
      g.font = font;
      g.letterSpacing = letterSpacing;

      const whole = g.measureText(word);
      const x = w / 2 - (whole.actualBoundingBoxRight - whole.actualBoundingBoxLeft) / 2;
      const y = h / 2 + (whole.actualBoundingBoxAscent - whole.actualBoundingBoxDescent) / 2;

      const found = findWordCounter(word, pick, family, weight, trackingRatio, x, y, fit, w, h);

      mark = {
        font,
        size: fit,
        letterSpacing,
        x,
        y,
        cx: found.cx,
        cy: found.cy,
        safeR: found.safeR,
        mask: found.mask,
        maskBox: found.maskBox,
      };
      drawn = '';
      draw(k);
      wake();
    };

    const draw = (progress: number) => {
      if (!mark || !size.w) return;
      const { w, h, dpr } = size;
      const key = `${progress.toFixed(5)}|${w}|${h}|${colours.ground}|${colours.ink}|${risen ? 1 : 0}`;
      if (key === drawn) return;
      drawn = key;

      const full = Math.hypot(w / 2 / mark.safeR, h / 2 / mark.safeR) * 1.08;
      const z = progress * 0.7 + smooth(progress) * 0.3;
      const s = full ** z;
      const m = smooth(clamp(progress * 1.25, 0, 1));
      const tx = mark.cx + (w / 2 - mark.cx) * m;
      const ty = mark.cy + (h / 2 - mark.cy) * m;

      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, cv.width, cv.height);
      if (progress >= 1) {
        if (risen) showBackdrop();
        return;
      }

      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = colours.ground;
      g.fillRect(0, 0, w, h);

      g.setTransform(dpr * s, 0, 0, dpr * s, dpr * (tx - mark.cx * s), dpr * (ty - mark.cy * s));
      g.globalCompositeOperation = 'destination-out';
      if (mark.mask && mark.maskBox.w > 0 && mark.maskBox.h > 0) {
        g.drawImage(mark.mask, mark.maskBox.l, mark.maskBox.t, mark.maskBox.w, mark.maskBox.h);
      }

      g.globalCompositeOperation = 'source-over';
      g.font = mark.font;
      g.letterSpacing = mark.letterSpacing;
      g.fillStyle = colours.ink;
      g.fillText(word, mark.x, mark.y);

      if (risen) showBackdrop();
    };

    const wake = () => {
      if (running || !visible) return;
      running = true;
      then = performance.now();
      frame = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      wake();
    });
    io.observe(el);

    recolour();
    const themed = new MutationObserver(recolour);
    themed.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'style', 'data-theme'],
    });
    const scheme = matchMedia('(prefers-color-scheme: dark)');
    scheme.addEventListener('change', recolour);
    window.addEventListener('scroll', wake, { passive: true });
    const ro = new ResizeObserver(() => measure());
    ro.observe(cv);

    document.fonts.ready.then(measure);
    document.fonts.addEventListener('loadingdone', measure);

    function tick(now: number) {
      const dt = Math.min(0.05, (now - then) / 1000);
      then = now;
      const b = el!.getBoundingClientRect();
      const target = clamp(-b.top / Math.max(1, b.height - window.innerHeight), 0, 1);
      p = Math.abs(target - p) > 0.5 ? target : p + (target - p) * (1 - Math.exp(-dt * 7));
      if (Math.abs(target - p) < 0.0002) p = target;
      const zFrac = clamp(zoomFraction, 0.15, 0.96);
      k = clamp(p / zFrac, 0, 1);
      draw(k);
      onProgressRef.current?.(p);

      const e = k * 0.6 + smooth(k) * 0.4;
      if (imgEl) {
        imgEl.style.transform = `translate3d(0, ${((1 - e) * window.innerHeight * 0.07).toFixed(1)}px, 0) scale(${(1.3 - 0.3 * e).toFixed(4)})`;
      }
      hintEl!.style.opacity = (0.78 * (1 - clamp(p / 0.05, 0, 1))).toFixed(3);

      // Hide the canvas pointer interception once fully zoomed through the counter so underlying WebGL hovers work!
      cv!.style.pointerEvents = k >= 1 ? 'none' : 'auto';

      if (!landed && p > Math.min(0.96, zFrac + 0.06)) {
        landed = true;
        setArrived(true);
      } else if (landed && p < zFrac) {
        landed = false;
        setArrived(false);
      }

      running = visible && p !== target;
      if (running) frame = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(riseTimer);
      window.removeEventListener('scroll', wake);
      io.disconnect();
      ro.disconnect();
      themed.disconnect();
      cv.removeEventListener('animationend', settle);
      scheme.removeEventListener('change', recolour);
      document.fonts.removeEventListener('loadingdone', measure);
    };
  }, [word, pick, ground, ink, weight, isStatic, zoomFraction]);

  return (
    <section
      ref={host}
      className={`portal-reveal${isStatic ? ' portal-reveal--static' : ' portal-reveal--rise'}${className ? ` ${className}` : ''}`}
      style={{
        height: isStatic ? 'auto' : `${(length + 1) * 100}svh`,
        background: ground,
      }}
    >
      <div className="portal-reveal__sticky">
        {renderBackdrop ? (
          <div ref={backdropWrap} className="portal-reveal__backdrop">
            {renderBackdrop}
          </div>
        ) : image ? (
          <img ref={photo} src={image.src} alt={image.alt} className="portal-reveal__photo" />
        ) : null}
        <canvas ref={canvas} aria-hidden="true" className="portal-reveal__canvas" />
        <h2 className="portal-reveal__sr">{word}</h2>
        <p ref={hint} aria-hidden="true" className="portal-reveal__hint" style={{ color: ink }}>
          {hintLabel}
        </p>
        <div data-arrived={isStatic || arrived} className="portal-reveal__outro">
          {children}
        </div>
      </div>
    </section>
  );
}

export default StickyPortalReveal;
