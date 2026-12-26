import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, MutableRefObject } from 'react';
import * as THREE from 'three';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import './cylinder-tunnel-gallery.css';

export const TUBE = { radius: 6, length: 70, around: 14, rings: 28, fill: 0.93 };

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a: number, b: number, v: number) => {
  const k = clamp01((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};

/** Camera for dive progress p (0 = at the mouth looking down the tube, 1 = turned to face the wall). */
export function cameraAt(p: number) {
  const dive = smooth(0, 0.62, p);
  const turn = smooth(0.55, 1, p);
  const z = -2 - dive * (TUBE.length - 16) - turn * 4;
  return { z, y: -turn * TUBE.radius * 0.18, pitch: turn * (Math.PI / 2) };
}

/**
 * Center and orientation of tile (ring, i): on the inner wall, facing the axis, image-up along +z.
 * Rings alternate by half a tile, like brickwork.
 */
export function tileAt(ring: number, i: number) {
  const step = (Math.PI * 2) / TUBE.around;
  const theta = i * step + (ring % 2 ? step / 2 : 0);
  const pitch = TUBE.length / TUBE.rings;
  return {
    x: TUBE.radius * Math.cos(theta),
    y: TUBE.radius * Math.sin(theta),
    z: -(ring + 0.5) * pitch,
    theta,
    w: TUBE.radius * step * TUBE.fill,
    h: pitch * TUBE.fill,
  };
}

/** Which photo a tile shows: neighbors around and along the tube avoid repeating. */
export function photoFor(ring: number, i: number, n: number) {
  return (i * 3 + ring * 5 + (ring % 2) * 7) % n;
}

/** Unattended loop: dive in, hold on the wall, float back out (period in seconds). */
export function autoDive(t: number, period = 11) {
  const c = (t % period) / period;
  if (c < 0.12) return 0;
  if (c < 0.5) return smooth(0.12, 0.5, c);
  if (c < 0.66) return 1;
  return 1 - smooth(0.66, 1, c);
}

/** Adapts vertical FOV across phone portrait, tablet, desktop, and ultrawide screens. */
function fovForAspect(aspect: number) {
  if (aspect < 0.65) return 82;
  if (aspect < 1.0) return 76;
  if (aspect >= 1.9) return 64;
  return 70;
}

/** Resolves a CSS custom property into a THREE.Color without hardcoded hex in TSX. */
function resolveThreeColor(cssVar: string, within: HTMLElement, fallback: string): THREE.Color {
  const probe = document.createElement('span');
  probe.style.cssText = 'position:absolute;width:0;height:0;visibility:hidden';
  probe.style.color = cssVar;
  within.appendChild(probe);
  const resolved = getComputedStyle(probe).color || fallback;
  probe.remove();
  try {
    return new THREE.Color(resolved);
  } catch {
    return new THREE.Color(fallback);
  }
}

export type TunnelImage = { src: string; alt?: string };

export type CylinderTunnelGalleryProps = {
  images?: TunnelImage[];
  /** "scroll": follows page scroll through pinned track. "auto": loops. "controlled": reads progressRef (0..1). */
  mode?: 'scroll' | 'auto' | 'controlled';
  /** When true, fills its positioned parent (e.g. inside StickyPortalReveal) without creating a sticky pin. */
  embedded?: boolean;
  /** External normalized scroll progress (0..1) used when mode === "controlled". */
  progressRef?: MutableRefObject<number>;
  /** Optional CSS scroll length override for the track in scroll mode. */
  track?: string;
  /** Optional CSS height override for the pinned view. */
  height?: string;
  /** Twist speed in turns per minute. */
  spin?: number;
  /** Optional hint label shown near the bottom of the tunnel mouth. */
  hintLabel?: string;
  /** Pause motion toggle from parent page. */
  paused?: boolean;
  className?: string;
  style?: CSSProperties;
};

const DEFAULT_LABELS = [
  'Main Stage',
  'Concert',
  'Tech Arena',
  'Spotlight',
  'Cultural',
  'Backstage',
  'Crowd',
  'Light Show',
  'Dance',
  'Code Fest',
  'Robotics',
  'Drama',
  'Music',
  'Sports',
  'Campus',
  'Finale',
];

export const DEFAULT_TUNNEL_IMAGES: TunnelImage[] = DEFAULT_LABELS.map((label, i) => ({
  src: `/media/tunnel/tile-${String(i + 1).padStart(2, '0')}.png`,
  alt: `Udhayam 2027 gallery slot ${i + 1} - ${label}`,
}));

/** White rounded-rectangle mask, so tiles get soft corners without extra geometry. */
function roundedMask() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  if (g) {
    g.fillStyle = 'rgb(0, 0, 0)';
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = 'rgb(255, 255, 255)';
    g.beginPath();
    if (typeof g.roundRect === 'function') {
  g.roundRect(3, 3, 122, 122, 9);
} else {
  g.rect(3, 3, 122, 122);
}
    g.fill();
  }
  return new THREE.CanvasTexture(c);
}

export default function CylinderTunnelGallery({
  images = DEFAULT_TUNNEL_IMAGES,
  mode = 'scroll',
  embedded = false,
  progressRef,
  track,
  height,
  spin = 1.4,
  hintLabel = 'Scroll to dive',
  paused = false,
  className,
  style,
}: CylinderTunnelGalleryProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hintRef = useRef<HTMLParagraphElement | null>(null);
  const reduced = useReducedMotion();
  const [webglFailed, setWebglFailed] = useState(false);

  const list = images.length ? images : DEFAULT_TUNNEL_IMAGES;
  const staticMotion = reduced || paused;

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas || webglFailed) return;

    let gl: THREE.WebGLRenderer;
    try {
      gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    } catch {
      setWebglFailed(true);
      return;
    }

    const bgColor = resolveThreeColor('var(--color-tunnel-bg)', root, 'rgb(243, 243, 241)');
    const groutColor = resolveThreeColor('var(--color-tunnel-grout)', root, 'rgb(246, 246, 244)');
    const endColor = resolveThreeColor('var(--color-tunnel-end)', root, 'rgb(11, 11, 13)');

    gl.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.setClearColor(bgColor, 1);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 200);
    camera.rotation.order = 'YXZ';

    const tube = new THREE.Group();
    scene.add(tube);

    // Grout cylinder behind the flat chord tiles so edges never dip behind it
    const wallGeo = new THREE.CylinderGeometry(
      TUBE.radius + 0.45,
      TUBE.radius + 0.45,
      TUBE.length + 2,
      64,
      1,
      true,
    );
    wallGeo.rotateX(Math.PI / 2);
    wallGeo.translate(0, 0, -TUBE.length / 2);
    const wallMat = new THREE.MeshBasicMaterial({ color: groutColor, side: THREE.BackSide });
    tube.add(new THREE.Mesh(wallGeo, wallMat));

    // Far-end dark disc
    const endGeo = new THREE.CircleGeometry(TUBE.radius + 0.5, 64);
    const endMat = new THREE.MeshBasicMaterial({ color: endColor });
    const end = new THREE.Mesh(endGeo, endMat);
    end.position.z = -TUBE.length + 0.02;
    tube.add(end);

    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    const mask = roundedMask();
    const textures = list.map((im) => {
      const t = loader.load(im.src);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
      return t;
    });

    const sample = tileAt(0, 0);
    const tileGeo = new THREE.PlaneGeometry(sample.w, sample.h);
    const n = textures.length;
    const groups: { mesh: THREE.InstancedMesh; slots: { ring: number; i: number }[] }[] = [];
    const byPhoto: { ring: number; i: number }[][] = textures.map(() => []);
    for (let ring = 0; ring < TUBE.rings; ring++) {
      for (let i = 0; i < TUBE.around; i++) {
        byPhoto[photoFor(ring, i, n)].push({ ring, i });
      }
    }

    const mats: THREE.MeshBasicMaterial[] = [];
    const m4 = new THREE.Matrix4();
    const basis = (t: ReturnType<typeof tileAt>, lift: number, scale: number) => {
      const s = Math.sin(t.theta);
      const c = Math.cos(t.theta);
      m4.makeBasis(
        new THREE.Vector3(s * scale, -c * scale, 0),
        new THREE.Vector3(0, 0, scale),
        new THREE.Vector3(-c, -s, 0),
      );
      m4.setPosition(t.x * (1 - lift), t.y * (1 - lift), t.z);
      return m4;
    };

    textures.forEach((tex, k) => {
      const mat = new THREE.MeshBasicMaterial({ map: tex, alphaMap: mask, alphaTest: 0.5 });
      mats.push(mat);
      const slots = byPhoto[k];
      const mesh = new THREE.InstancedMesh(tileGeo, mat, Math.max(1, slots.length));
      mesh.count = slots.length;
      slots.forEach((sl, j) => mesh.setMatrixAt(j, basis(tileAt(sl.ring, sl.i), 0, 1)));
      mesh.instanceMatrix.needsUpdate = true;
      tube.add(mesh);
      groups.push({ mesh, slots });
    });

    // Hover lift under desktop pointer
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2(9, 9);
    let hovered: { g: number; j: number } | null = null;
    let hoverAmt = 0;
    let disposed = false;

    const setTile = (g: number, j: number, amt: number) => {
      if (disposed || !groups[g]) return;
      const sl = groups[g].slots[j];
      groups[g].mesh.setMatrixAt(j, basis(tileAt(sl.ring, sl.i), 0.06 * amt, 1 + 0.08 * amt));
      groups[g].mesh.instanceMatrix.needsUpdate = true;
    };

    let W = 1;
    let H = 1;
    const resize = (w: number, h: number) => {
      W = Math.max(1, w);
      H = Math.max(1, h);
      gl.setSize(W, H, false);
      const aspect = W / H;
      camera.aspect = aspect;
      camera.fov = fovForAspect(aspect);
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(([entry]) => {
      if (!entry) return;
      resize(entry.contentRect.width, entry.contentRect.height);
    });
    ro.observe(canvas);

    let scrollP = 0;
    const readScroll = () => {
      if (mode !== 'scroll') return;
      const r = root.getBoundingClientRect();
      const run = r.height - window.innerHeight;
      scrollP = run > 0 ? clamp01(-r.top / run) : 0;
    };
    window.addEventListener('scroll', readScroll, { passive: true });
    readScroll();

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const rect = canvas.getBoundingClientRect();
      ndc.set(
        ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
        -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1,
      );
    };
    const onLeave = () => ndc.set(9, 9);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerleave', onLeave);

    let p = 0;
    let twist = 0;
    let last = performance.now();
    const born = last;
    let raf = 0;
    let visible = true;

    const frame = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const target =
        mode === 'controlled'
          ? clamp01(progressRef?.current ?? 0)
          : staticMotion
            ? mode === 'auto'
              ? 0
              : scrollP
            : mode === 'auto'
              ? autoDive((now - born) / 1000)
              : scrollP;

      p += (target - p) * (staticMotion ? 1 : Math.min(1, dt * 6));
      if (!staticMotion) twist += dt * spin * ((Math.PI * 2) / 60);
      tube.rotation.z = twist;

      const cam = cameraAt(p);
      camera.position.set(0, cam.y, cam.z);
      camera.rotation.set(cam.pitch, 0, 0);

      if (hintRef.current) {
        hintRef.current.style.opacity = String(clamp01(1 - p / 0.14));
      }

      let hit: { g: number; j: number } | null = null;
      if (ndc.x < 2) {
        ray.setFromCamera(ndc, camera);
        let best = Infinity;
        groups.forEach((gr, g) => {
          const hits = ray.intersectObject(gr.mesh, false);
          if (hits.length && hits[0].distance < best && hits[0].instanceId != null) {
            best = hits[0].distance;
            hit = { g, j: hits[0].instanceId };
          }
        });
      }

      const nextHit = hit as { g: number; j: number } | null;
      if (!nextHit || !hovered || nextHit.g !== hovered.g || nextHit.j !== hovered.j) {
        if (hovered) setTile(hovered.g, hovered.j, 0);
        hovered = nextHit;
        hoverAmt = 0;
      }
      if (hovered) {
        hoverAmt += (1 - hoverAmt) * Math.min(1, dt * 10);
        setTile(hovered.g, hovered.j, staticMotion ? 1 : hoverAmt);
      }
      canvas.style.cursor = hovered ? 'pointer' : '';

      gl.render(scene, camera);
      raf = visible ? requestAnimationFrame(frame) : 0;
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      if (visible && !raf && !disposed) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    });
    io.observe(canvas);
    raf = requestAnimationFrame(frame);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('scroll', readScroll);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      groups.forEach((g) => g.mesh.dispose());
      mats.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      mask.dispose();
      tileGeo.dispose();
      wallGeo.dispose();
      wallMat.dispose();
      endGeo.dispose();
      endMat.dispose();
      gl.dispose();
    };
  }, [list, mode, spin, staticMotion, webglFailed, progressRef]);

  const rootStyle: CSSProperties = {
    ...(track && !embedded ? { height: mode === 'scroll' ? track : height } : {}),
    ...style,
  };
  const pinStyle: CSSProperties | undefined =
    height && !embedded ? { height, minHeight: height } : undefined;

  if (webglFailed) {
    return (
      <div
        className={`ctg-root${embedded ? ' ctg-root--embedded' : ''} ctg-fallback${className ? ` ${className}` : ''}`}
        style={style}
        aria-label="Gallery preview"
      >
        {list.map((im, i) => (
          <img key={`${im.src}-${i}`} src={im.src} alt={im.alt ?? `Gallery image ${i + 1}`} loading="lazy" />
        ))}
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      className={`ctg-root ctg-root--${embedded ? 'embedded' : mode}${className ? ` ${className}` : ''}`}
      style={rootStyle}
    >
      <div className="ctg-pin" style={pinStyle}>
        <canvas ref={canvasRef} className="ctg-canvas" aria-hidden="true" />
        {mode === 'scroll' && !embedded && hintLabel ? (
          <p ref={hintRef} className="ctg-hint" aria-hidden="true">
            {hintLabel}
          </p>
        ) : null}
      </div>
      <ul className="ctg-sr">
        {list.map((im, i) => (
          <li key={`${im.src}-${i}`}>{im.alt ?? `Image ${i + 1}`}</li>
        ))}
      </ul>
    </div>
  );
}
