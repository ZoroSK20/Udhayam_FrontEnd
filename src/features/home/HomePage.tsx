import { useRef, useState } from 'react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { MagneticButton } from '../../components/ui/MagneticButton';
import { RescueScrollLoader } from '../../components/ui/RescueScrollLoader';
import { HeroArtwork } from './HeroArtwork';
import { FlipCountdown } from './FlipCountdown';
import { NewspaperSection } from './NewspaperSection';
import { GuestsSection } from './GuestsSection';
import { RecapSection } from './RecapSection';
import { PassesSection } from './PassesSection';
import { FaqSection } from './FaqSection';
import { CampusMapSection } from './CampusMapSection';
import './home.css';

export function HomePage() {
  const root = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [paused, setPaused] = useState(false);

  useGSAP(
    () => {
      if (reduced || paused || !root.current) return;

      gsap.to('.hero-hand--left', {
        y: -5,
        duration: 2.8,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
      gsap.to('.hero-hand--right', {
        y: 5,
        duration: 3.1,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
    },
    { scope: root, dependencies: [reduced, paused], revertOnUpdate: true },
  );

  return (
    <div className={`home${paused ? ' motion-paused' : ''}`} ref={root}>
      <RescueScrollLoader targetId="recap" paused={paused} />
      <section className="hero" aria-label="Udhayam hero">
        <HeroArtwork />
        <div className="hero-content">
          <div className="hero-institute">
            <p>KIT - Kalaignarkarunanidhi Institute of Technology</p>
            <span>Coimbatore</span>
          </div>

          <h1 className="hero-title">
            <img
              className="hero-title-img"
              src="/media/hero-title-udhayam.png"
              alt="UDHAYAM"
              decoding="sync"
            />
          </h1>

          <div className="hero-sub">
            <MagneticButton href="#passes">
              Get your pass <span aria-hidden="true">→</span>
            </MagneticButton>
            <MagneticButton href="/events" variant="secondary">
              Explore events
            </MagneticButton>
          </div>

          <div className="hero-bottomline">
            <span>KIT / COIMBATORE</span>
            <span>YOUR NEXT CHAPTER STARTS HERE.</span>
            <button
              type="button"
              onClick={() => setPaused((value) => !value)}
              aria-pressed={paused}
            >
              {paused ? 'Resume motion ▶' : 'Pause motion Ⅱ'}
            </button>
          </div>
        </div>
      </section>
      <FlipCountdown paused={paused} />
      <NewspaperSection />
      <GuestsSection paused={paused} />
      <RecapSection paused={paused} />
      <PassesSection paused={paused} />
      <FaqSection paused={paused} />
      <CampusMapSection paused={paused} />
    </div>
  );
}
