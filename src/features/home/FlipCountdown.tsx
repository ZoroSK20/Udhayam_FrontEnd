import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { site } from '../../content/site';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import './flip-countdown.css';

gsap.registerPlugin(ScrollTrigger);

const WEB_PATTERN_FOR_TILE = [1, 3, 2, 4, 5, 1, 4, 2] as const;
const COUNTDOWN_LETTERS = site.countdownTitle.split('');

interface FlipDigitProps {
  digit: string;
  animate: boolean;
  tileIndex: number;
}

function FlipDigit({ digit, animate, tileIndex }: FlipDigitProps) {
  const [current, setCurrent] = useState(digit);
  const [previous, setPrevious] = useState(digit);
  const [flipping, setFlipping] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (digit === current) return;

    if (!animate) {
      setPrevious(digit);
      setCurrent(digit);
      setFlipping(false);
      return;
    }

    setPrevious(current);
    setCurrent(digit);
    setFlipping(true);

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setPrevious(digit);
      setFlipping(false);
      timerRef.current = null;
    }, 420);
  }, [digit, current, animate]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const patternId = WEB_PATTERN_FOR_TILE[tileIndex % WEB_PATTERN_FOR_TILE.length];
  const isMirrored = tileIndex >= 5;

  return (
    <div
      className={`tile-hang${flipping ? ' is-flipping' : ''}`}
      style={{ '--sway-delay': `${(tileIndex % 4) * -0.75}s` } as CSSProperties}
    >
      <img
        className={`tile-web-img${isMirrored ? ' is-mirrored' : ''}`}
        src={`/media/countdown-web-${patternId}.png`}
        alt=""
        aria-hidden="true"
        decoding="async"
      />
      <div className="flip-tile" aria-hidden="true">
        <span className="tile-eyelet" />
        <div className="tile-half tile-half--top">
          <span>{current}</span>
        </div>
        <div className="tile-half tile-half--bottom">
          <span>{flipping ? previous : current}</span>
        </div>
        {flipping && (
          <>
            <div className="tile-flap tile-flap--top" key={`top-${previous}-${current}`}>
              <span>{previous}</span>
            </div>
            <div className="tile-flap tile-flap--bottom" key={`bot-${previous}-${current}`}>
              <span>{current}</span>
            </div>
          </>
        )}
        <span className="tile-hinge tile-hinge--left" />
        <span className="tile-hinge tile-hinge--right" />
        <span className="tile-seam" />
      </div>
    </div>
  );
}

function getTimeLeft(targetMs: number, nowMs: number) {
  const totalSeconds = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds };
}

interface FlipCountdownProps {
  paused?: boolean;
}

export function FlipCountdown({ paused = false }: FlipCountdownProps) {
  const reduced = useReducedMotion();
  const [titleRolled, setTitleRolled] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const spiderActorRef = useRef<HTMLDivElement>(null);
  const spiderSpriteRef = useRef<HTMLImageElement>(null);
  const draglineRef = useRef<HTMLSpanElement>(null);

  const targetMs = new Date(site.EVENT_DATE).getTime();
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 250);
    return () => window.clearInterval(id);
  }, []);

  const animate = !reduced && !paused;

  useGSAP(
    () => {
      if (!animate || !headingRef.current) return;
      let resetTimer: number | null = null;

      const trigger = ScrollTrigger.create({
        trigger: headingRef.current,
        start: 'top 85%',
        once: true,
        onEnter: () => {
          setTitleRolled(true);
          resetTimer = window.setTimeout(() => setTitleRolled(false), 1250);
        },
      });

      return () => {
        trigger.kill();
        if (resetTimer !== null) window.clearTimeout(resetTimer);
      };
    },
    { scope: headingRef, dependencies: [animate], revertOnUpdate: true },
  );

  useGSAP(
    () => {
      const actor = spiderActorRef.current;
      const sprite = spiderSpriteRef.current;
      const line = draglineRef.current;
      if (!actor || !sprite || !line) return;

      if (!animate) {
        gsap.set(actor, { left: '12%', top: -7, rotation: 90, scaleX: 1, scaleY: 1, zIndex: 14 });
        gsap.set(line, { opacity: 0, height: 0 });
        return;
      }

      const syncDragline = () => {
        const curTop = Number(gsap.getProperty(actor, 'top'));
        const curLeft = actor.style.left || '12%';
        if (curTop > 20) {
          line.style.opacity = '0.9';
          line.style.left = curLeft;
          line.style.height = `${Math.max(0, curTop - 10)}px`;
        } else {
          line.style.opacity = '0';
          line.style.height = '0px';
        }
      };

      // Fast 2D leg-scuttle micro-tilt
      gsap.to(sprite, {
        rotation: 5,
        scaleY: 0.94,
        duration: 0.13,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });

      gsap.set(actor, { left: '3%', top: -7, rotation: 90, scaleX: 1, scaleY: 1, zIndex: 14 });
      syncDragline();

      const tl = gsap.timeline({
        repeat: -1,
        onUpdate: syncDragline,
      });

      // 1. Crawl right along top of pipe, then wrap around the pipe barrel (front -> behind -> top)
      tl.to(actor, { left: '15%', duration: 1.25, ease: 'none' })
        .to(actor, { left: '16.5%', top: 5, duration: 0.22, ease: 'sine.in' })
        .to(actor, { left: '18%', top: 15, duration: 0.22, ease: 'sine.out' })
        .set(actor, { zIndex: 7 })
        .to(actor, { left: '19.5%', top: 5, duration: 0.22, ease: 'sine.in' })
        .to(actor, { left: '21%', top: -7, duration: 0.22, ease: 'sine.out' })
        .set(actor, { zIndex: 14 })
        // 2. Crawl to DAYS/HOURS gap and rappel down silk thread onto web
        .to(actor, { left: '29%', duration: 0.9, ease: 'none' })
        .to(actor, { rotation: 180, duration: 0.24, ease: 'power1.out' })
        .to(actor, { top: 130, duration: 1.4, ease: 'power1.inOut' })
        .to(actor, { top: 123, duration: 0.4, ease: 'sine.inOut' })
        // 3. Climb back up onto top of pipe
        .to(actor, { rotation: 0, duration: 0.26, ease: 'power1.out' })
        .to(actor, { top: -7, duration: 1.3, ease: 'power1.inOut' })
        // 4. Crawl across top of pipe, wrap around again above center, then move to SECONDS web
        .to(actor, { rotation: 90, duration: 0.2, ease: 'power1.out' })
        .to(actor, { left: '50%', duration: 1.7, ease: 'none' })
        .to(actor, { left: '51.5%', top: 15, duration: 0.28, ease: 'sine.inOut' })
        .set(actor, { zIndex: 7 })
        .to(actor, { left: '53.5%', top: -7, duration: 0.3, ease: 'sine.inOut' })
        .set(actor, { zIndex: 14 })
        .to(actor, { left: '72%', duration: 1.5, ease: 'none' })
        // 5. Drop down over SECONDS web and climb back up
        .to(actor, { rotation: 180, duration: 0.22, ease: 'power1.out' })
        .to(actor, { top: 118, duration: 1.3, ease: 'power1.inOut' })
        .to(actor, { top: 112, duration: 0.38, ease: 'sine.inOut' })
        .to(actor, { rotation: 0, duration: 0.24, ease: 'power1.out' })
        .to(actor, { top: -7, duration: 1.25, ease: 'power1.inOut' })
        // 6. Crawl to right pipe mouth, tuck legs and enter INSIDE the hollow pipe
        .to(actor, { rotation: 90, duration: 0.2, ease: 'power1.out' })
        .to(actor, { left: '98%', duration: 2.1, ease: 'none' })
        .to(actor, { left: '101.2%', top: 5, rotation: 270, scaleX: 0.46, scaleY: 0.76, duration: 0.42, ease: 'sine.inOut' })
        .set(actor, { zIndex: 10 })
        // 7. Travel THROUGH the inside of the hollow pipe (visible through pipe cutaway slots)
        .to(actor, { left: '-1.2%', duration: 3.4, ease: 'none' })
        // 8. Emerge from the left open pipe mouth back onto the top rim
        .set(actor, { zIndex: 14 })
        .to(actor, { left: '3%', top: -7, rotation: 450, scaleX: 1, scaleY: 1, duration: 0.45, ease: 'sine.inOut' })
        .set(actor, { rotation: 90 });
    },
    { scope: stageRef, dependencies: [animate], revertOnUpdate: true },
  );

  const { days, hours, minutes, seconds } = getTimeLeft(targetMs, nowMs);

  const groups = [
    { label: 'DAYS', value: String(days).padStart(2, '0') },
    { label: 'HOURS', value: String(hours).padStart(2, '0') },
    { label: 'MINUTES', value: String(minutes).padStart(2, '0') },
    { label: 'SECONDS', value: String(seconds).padStart(2, '0') },
  ];

  let tileCounter = 0;

  return (
    <section
      id="countdown"
      className="countdown"
      aria-label={`Event countdown: ${days} days, ${hours} hours, ${minutes} minutes, ${seconds} seconds`}
    >
      <div className="countdown-inner">
        <header className="countdown-topbar">
          <div className="countdown-brand">
            <span className="countdown-brand-mark">
              U<span aria-hidden="true">.</span>
            </span>
            <span className="countdown-brand-name">UDHAYAM</span>
          </div>
          <span className="countdown-venue">KIT / COIMBATORE</span>
        </header>

        <div className="countdown-stage" ref={stageRef}>
          <div className="countdown-rail-wrap">
            {/* Dark interior bore behind the inside-pipe spider (z-index 9) */}
            <div className="countdown-pipe-bore" aria-hidden="true" />

            {/* Front hollow pipe shell with cutaway inspection slots (z-index 11) */}
            <div className="countdown-pipe-front" aria-hidden="true">
              <span className="pipe-mouth pipe-mouth--left" />
              <span className="pipe-shell pipe-shell--1">
                <span className="pipe-sheen" />
              </span>
              <span className="pipe-slot" />
              <span className="pipe-shell pipe-shell--2">
                <span className="pipe-sheen" />
              </span>
              <span className="pipe-slot" />
              <span className="pipe-shell pipe-shell--3">
                <span className="pipe-sheen" />
              </span>
              <span className="pipe-slot" />
              <span className="pipe-shell pipe-shell--4">
                <span className="pipe-sheen" />
              </span>
              <span className="pipe-mouth pipe-mouth--right" />
            </div>

            {/* 2D Spider & Silk Dragline */}
            <span className="spider-dragline" ref={draglineRef} aria-hidden="true" />
            <div className="spider-actor" ref={spiderActorRef} aria-hidden="true">
              <img
                ref={spiderSpriteRef}
                className="spider-sprite"
                src="/media/countdown-spider.png"
                alt=""
                decoding="async"
              />
            </div>

            <div className="countdown-groups" role="timer" aria-live="off">
              {groups.map((group) => (
                <div className="countdown-unit" key={group.label}>
                  <div className="countdown-pair">
                    {group.value.split('').map((ch, idx) => {
                      const currentIdx = tileCounter++;
                      return (
                        <FlipDigit
                          key={`${group.label}-${idx}`}
                          digit={ch}
                          animate={animate}
                          tileIndex={currentIdx}
                        />
                      );
                    })}
                  </div>
                  <span className="countdown-label">{group.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <h2
          ref={headingRef}
          className={`countdown-heading${titleRolled ? ' is-rolled' : ''}`}
          tabIndex={0}
          aria-label={site.countdownTitle}
        >
          {COUNTDOWN_LETTERS.map((char, i) => (
            <span
              className="cd-roll-char"
              key={`${char}-${i}`}
              style={{ '--char-i': i } as CSSProperties}
              aria-hidden="true"
            >
              <span className="cd-roll-track">
                <span className="cd-roll-face cd-roll-face--top">{char}</span>
                <span className="cd-roll-face cd-roll-face--bot">{char}</span>
              </span>
            </span>
          ))}
        </h2>
      </div>
    </section>
  );
}
