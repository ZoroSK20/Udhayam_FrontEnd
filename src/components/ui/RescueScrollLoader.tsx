import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import './rescue-scroll-loader.css';

interface RescueScrollLoaderProps {
  /** Target element id where the rescue catch completes (defaults to "recap"). */
  targetId?: string;
  /** Respects global motion toggle from HomePage. */
  paused?: boolean;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a: number, b: number, v: number) => {
  const k = clamp01((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};

// Measured intrinsic ratios from /media/rescue-climber.png (359x816) and /media/rescue-caught.png (560x462)
const CLIMBER_RATIO = 816 / 359;
const CAUGHT_RATIO = 462 / 560;

/** Builds an organic braided secondary filament weaving around a quadratic main strand. */
function buildHelixStrand(
  x0: number,
  y0: number,
  cxCtrl: number,
  cyCtrl: number,
  x1: number,
  y1: number,
  waves: number,
  amp: number,
  phase: number,
) {
  const steps = Math.max(4, Math.round(waves * 4));
  let d = '';
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const inv = 1 - t;
    const bx = inv * inv * x0 + 2 * inv * t * cxCtrl + t * t * x1;
    const by = inv * inv * y0 + 2 * inv * t * cyCtrl + t * t * y1;
    // Taper amplitude cleanly at both attachment points
    const envelope = Math.sin(t * Math.PI);
    const wave = Math.sin(t * Math.PI * 2 * waves + phase) * amp * (0.35 + 0.65 * envelope);
    const px = bx + wave;
    d += `${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${by.toFixed(1)} `;
  }
  return d.trim();
}

/**
 * Right-edge scroll progress loader styled as a realistic 2D comic rescue:
 * an acrobat rappels hand-over-hand down organic braided silk from Hero to Guests,
 * firing a silk line that catches and lifts the falling woman right at Recap.
 */
export function RescueScrollLoader({
  targetId = 'recap',
  paused = false,
}: RescueScrollLoaderProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const climberRef = useRef<HTMLImageElement>(null);
  const caughtRef = useRef<HTMLImageElement>(null);

  const topInkRef = useRef<SVGPathElement>(null);
  const topSilkRef = useRef<SVGPathElement>(null);
  const topBraidRef = useRef<SVGPathElement>(null);

  const dropInkRef = useRef<SVGPathElement>(null);
  const dropSilkRef = useRef<SVGPathElement>(null);
  const dropBraidRef = useRef<SVGPathElement>(null);
  const dropTipRef = useRef<SVGCircleElement>(null);

  const splayGroupRef = useRef<SVGGElement>(null);
  const splayPathsRef = useRef<(SVGPathElement | null)[]>([]);

  const reduced = useReducedMotion();
  const isStatic = reduced || paused;

  useEffect(() => {
    const root = rootRef.current;
    const climberEl = climberRef.current;
    const caughtEl = caughtRef.current;
    if (!root || !climberEl || !caughtEl) return;

    let p = 0;
    let fade = 0;
    let targetP = 0;
    let targetFade = 0;
    let velocity = 0;
    let swayPos = 0;
    let swayVel = 0;
    let lastScrollY = window.scrollY;
    let then = performance.now();
    let raf = 0;
    let running = false;

    const readTargets = () => {
      const sy = window.scrollY;
      const vh = Math.max(1, window.innerHeight);
      const targetEl = document.getElementById(targetId);

      if (!targetEl) {
        const docRun = Math.max(1, document.documentElement.scrollHeight - vh);
        targetP = clamp01(sy / docRun);
        targetFade = 0;
        return;
      }

      const recapTop = targetEl.getBoundingClientRect().top + sy;
      // Catch locks in just before/as Recap header centers on screen
      const rescueY = Math.max(1, recapTop - vh * 0.14);
      targetP = clamp01(sy / rescueY);

      // Hide smoothly once scrolling into fullscreen Recap -> "e" -> 3D tunnel
      const hideStart = recapTop + vh * 0.1;
      const hideEnd = recapTop + vh * 0.45;
      targetFade = clamp01((sy - hideStart) / Math.max(1, hideEnd - hideStart));
    };

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, (now - then) / 1000);
      then = now;
      readTargets();

      const currY = window.scrollY;
      const instantVel = (currY - lastScrollY) / Math.max(0.008, dt);
      lastScrollY = currY;
      velocity += (instantVel - velocity) * Math.min(1, dt * 10);

      if (isStatic) {
        p = targetP;
        fade = targetFade;
        swayPos = 0;
        swayVel = 0;
      } else {
        p += (targetP - p) * (1 - Math.exp(-dt * 11));
        fade += (targetFade - fade) * (1 - Math.exp(-dt * 9));
        if (Math.abs(targetP - p) < 0.0003) p = targetP;
        if (Math.abs(targetFade - fade) < 0.001) fade = targetFade;

        // Real damped spring pendulum physics driven by scroll impulses + gentle natural sway
        const impulse = Math.max(-6, Math.min(6, velocity * 0.0022));
        const restTarget = Math.sin(now * 0.0018) * 1.1 + impulse;
        const stiffness = 28;
        const damping = 5.4;
        const accel = (restTarget - swayPos) * stiffness - swayVel * damping;
        swayVel += accel * dt;
        swayPos += swayVel * dt;
      }

      const railW = root.clientWidth || 84;
      const railH = root.clientHeight || window.innerHeight;
      const cx = railW * 0.5;

      const climberW = climberEl.clientWidth || 44;
      const climberH = climberW * CLIMBER_RATIO;
      const caughtW = caughtEl.clientWidth || 74;
      const caughtH = caughtW * CAUGHT_RATIO;

      // Realistic chronological phases:
      // 0.00..0.80: acrobat rappels hand-over-hand while firing silk jet toward falling woman
      // 0.80..1.00: silk clasps onto her coat collar, absorbs drop recoil with elastic snap, and lifts her cleanly
      const rappel = smooth(0, 0.82, p);
      const shoot = smooth(0.05, 0.81, p);
      const catchAmt = smooth(0.79, 1.0, p);

      // Elastic damped tension wave at moment of catch (realistic rope stretch recoil)
      const catchRecoil =
        isStatic || catchAmt <= 0 || catchAmt >= 1
          ? 0
          : Math.sin(catchAmt * Math.PI * 2.15) * Math.exp(-catchAmt * 2.4) * 14;

      // Rhythmic hand-over-hand rappel cadence proportional to scroll distance
      const gripCadence = isStatic ? 0 : Math.sin(p * Math.PI * 8) * (1 - catchAmt) * 2.4;

      const minClimberTop = Math.max(94, railH * 0.13);
      const maxClimberTop = Math.max(minClimberTop + 44, railH * 0.43);
      const climberTop =
        minClimberTop + (maxClimberTop - minClimberTop) * rappel + Math.abs(gripCadence) * 0.8 + catchRecoil * 0.25;

      // Falling woman drops gently lower during pre-catch approach, catches elastic momentum dip, then lifts smoothly
      const fallingTop = Math.max(
        climberTop + climberH + 40,
        railH - caughtH - Math.max(24, railH * 0.055) - rappel * (railH * 0.03),
      );
      const savedTop = Math.min(fallingTop, climberTop + climberH + Math.max(46, railH * 0.085));
      const caughtTop = fallingTop + (savedTop - fallingTop) * catchAmt + catchRecoil;

      const swayDeg = isStatic ? 0 : swayPos + gripCadence * 0.7;
      // Girl starts tilted backward in freefall (-11deg) and levels smoothly into cradled rescue hold (+4.5deg)
      const caughtTilt = isStatic
        ? -11 * (1 - catchAmt) + 4.5 * catchAmt
        : -11 * (1 - catchAmt) + 4.5 * catchAmt + swayPos * (0.95 - catchAmt * 0.35);

      const swayPx = Math.sin((swayDeg * Math.PI) / 180) * 9;
      const caughtSwayPx = isStatic ? 0 : -swayPx * 0.55 + catchRecoil * 0.15;

      climberEl.style.transform = `translate3d(${swayPx.toFixed(1)}px, ${climberTop.toFixed(1)}px, 0) rotate(${swayDeg.toFixed(2)}deg)`;
      caughtEl.style.transform = `translate3d(${caughtSwayPx.toFixed(1)}px, ${caughtTop.toFixed(1)}px, 0) rotate(${caughtTilt.toFixed(2)}deg)`;

      const toSvgX = (px: number) => (px / Math.max(1, railW)) * 100;
      const toSvgY = (px: number) => (px / Math.max(1, railH)) * 1000;

      // Exact sprite attachment points centered on rail cx
      const anchorX = toSvgX(cx);
      const handTopX = toSvgX(cx + swayPx);
      const handTopY = toSvgY(climberTop + climberH * 0.032);

      // Lower shooting wrist sits at offset +0.027*W from top grip X (0.248 - 0.221 = +0.027)
      const handLowX = toSvgX(cx + swayPx + climberW * 0.027);
      const handLowY = toSvgY(climberTop + climberH * 0.96);

      // Upper chest/collar grip point on caught 2D figure (x = 0.48, y = 0.065)
      const tiltRad = (caughtTilt * Math.PI) / 180;
      const backX = toSvgX(cx + caughtSwayPx - Math.sin(tiltRad) * 6);
      const backY = toSvgY(caughtTop + caughtH * 0.075);

      // 1. Upper anchor braided silk cord
      const topMidX = (anchorX + handTopX) * 0.5 + swayPx * 0.45;
      const topMidY = handTopY * 0.52;
      const topPathD = `M ${anchorX.toFixed(1)} -12 Q ${topMidX.toFixed(1)} ${topMidY.toFixed(1)} ${handTopX.toFixed(1)} ${handTopY.toFixed(1)}`;
      topInkRef.current?.setAttribute('d', topPathD);
      topSilkRef.current?.setAttribute('d', topPathD);
      topBraidRef.current?.setAttribute(
        'd',
        buildHelixStrand(anchorX, -12, topMidX, topMidY, handTopX, handTopY, Math.max(3, handTopY / 42), 2.1, p * 4),
      );

      // 2. Shooting rescue silk cord -> extends smoothly downward then snaps taut on catch
      const tipX = handLowX + (backX - handLowX) * shoot;
      const tipY = handLowY + (backY - handLowY) * shoot;
      const tensionSag = (1 - catchAmt) * (5.5 + Math.abs(swayPx) * 0.6) + Math.abs(catchRecoil) * 0.45;
      const ropeLenSvg = Math.max(1, tipY - handLowY);
      const dropMidX = (handLowX + tipX) * 0.5 + tensionSag * (swayPx >= 0 ? -0.6 : 0.6);
      const dropMidY = (handLowY + tipY) * 0.5;
      const dropPathD = `M ${handLowX.toFixed(1)} ${handLowY.toFixed(1)} Q ${dropMidX.toFixed(1)} ${dropMidY.toFixed(1)} ${tipX.toFixed(1)} ${tipY.toFixed(1)}`;

      dropInkRef.current?.setAttribute('d', dropPathD);
      dropSilkRef.current?.setAttribute('d', dropPathD);
      dropBraidRef.current?.setAttribute(
        'd',
        buildHelixStrand(
          handLowX,
          handLowY,
          dropMidX,
          dropMidY,
          tipX,
          tipY,
          Math.max(2, ropeLenSvg / 36),
          1.9 * (1 - catchAmt * 0.35),
          p * 6,
        ),
      );

      // Small silk projectile bead visible ONLY while shooting through open air before catch
      if (dropTipRef.current) {
        const showBead = shoot > 0.04 && catchAmt < 0.2;
        dropTipRef.current.setAttribute('cx', tipX.toFixed(1));
        dropTipRef.current.setAttribute('cy', tipY.toFixed(1));
        dropTipRef.current.style.opacity = showBead ? (1 - catchAmt * 5).toFixed(2) : '0';
      }

      // 3. Organic splayed silk fan grasping coat shoulders when catch locks in (replaces cartoon crosshair)
      if (splayGroupRef.current) {
        const splayGrowth = smooth(0.76, 0.94, p);
        splayGroupRef.current.style.opacity = splayGrowth.toFixed(3);
        const offsets = [
          { dx: -11, dy: 11, c: -5 },
          { dx: -5.5, dy: 14, c: -2.5 },
          { dx: 0, dy: 16, c: 0 },
          { dx: 5.5, dy: 14, c: 2.5 },
          { dx: 11, dy: 11, c: 5 },
        ];
        offsets.forEach((o, idx) => {
          const el = splayPathsRef.current[idx];
          if (!el) return;
          const sx = backX;
          const sy = backY - 6;
          const ex = backX + o.dx * splayGrowth;
          const ey = backY + o.dy * splayGrowth;
          const cxQ = backX + o.c * splayGrowth;
          const cyQ = backY + o.dy * 0.35 * splayGrowth;
          el.setAttribute(
            'd',
            `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${cxQ.toFixed(1)} ${cyQ.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`,
          );
        });
      }

      // Hide smoothly past Recap top into tunnel
      root.style.opacity = (1 - fade).toFixed(3);
      root.style.transform = `translate3d(${(fade * 24).toFixed(1)}px, 0, 0)`;

      const settled =
        Math.abs(targetP - p) < 0.0005 &&
        Math.abs(targetFade - fade) < 0.002 &&
        Math.abs(velocity) < 1 &&
        Math.abs(swayVel) < 0.02;

      running = !isStatic && (!settled || fade < 0.99);
      if (running) raf = requestAnimationFrame(renderFrame);
    };

    const wake = () => {
      if (running) return;
      running = true;
      then = performance.now();
      raf = requestAnimationFrame(renderFrame);
    };

    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', wake, { passive: true });
    const ro = new ResizeObserver(wake);
    ro.observe(root);

    renderFrame(performance.now());

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', wake);
      window.removeEventListener('resize', wake);
      ro.disconnect();
    };
  }, [targetId, isStatic]);

  return (
    <div ref={rootRef} className="rescue-loader" aria-hidden="true">
      <svg
        className="rescue-loader__svg"
        viewBox="0 0 100 1000"
        preserveAspectRatio="none"
      >
        {/* Upper anchor braided silk rope */}
        <path
          ref={topInkRef}
          fill="none"
          stroke="var(--color-black)"
          strokeWidth="4.4"
          strokeLinecap="round"
        />
        <path
          ref={topSilkRef}
          fill="none"
          stroke="var(--color-event-cream)"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path
          ref={topBraidRef}
          fill="none"
          stroke="var(--color-ticket-edge)"
          strokeWidth="1.05"
          strokeLinecap="round"
        />

        {/* Lower organic rescue web line */}
        <path
          ref={dropInkRef}
          fill="none"
          stroke="var(--color-black)"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <path
          ref={dropSilkRef}
          fill="none"
          stroke="var(--color-event-cream)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          ref={dropBraidRef}
          fill="none"
          stroke="var(--color-ticket-edge)"
          strokeWidth="1"
          strokeLinecap="round"
        />

        {/* Tapered silk bead while shooting down pre-catch */}
        <circle
          ref={dropTipRef}
          cx="50"
          cy="0"
          r="2.6"
          fill="var(--color-event-cream)"
          stroke="var(--color-black)"
          strokeWidth="1.2"
        />
      </svg>

      <img
        ref={climberRef}
        src="/media/rescue-climber.png"
        alt=""
        className="rescue-loader__climber"
        decoding="async"
      />
      <img
        ref={caughtRef}
        src="/media/rescue-caught.png"
        alt=""
        className="rescue-loader__caught"
        decoding="async"
      />
      {/* Organic multi-tendril silk clasp rendered ABOVE coat at catch moment */}
      <svg
        className="rescue-loader__svg"
        viewBox="0 0 100 1000"
        preserveAspectRatio="none"
      >
        <g ref={splayGroupRef}>
          {[0, 1, 2, 3, 4].map((idx) => (
            <path
              key={idx}
              ref={(el) => {
                splayPathsRef.current[idx] = el;
              }}
              fill="none"
              stroke="var(--color-event-cream)"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          ))}
        </g>
      </svg>
    </div>
  );
}
