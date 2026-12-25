import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { MagneticButton } from '../../components/ui/MagneticButton';
import './events.css';

gsap.registerPlugin(ScrollTrigger);

interface ArenaCategory {
  id: 'technical' | 'non-technical' | 'cultural' | 'sports';
  title: string;
  highlights: string[];
  venue: string;
  details: string;
  hasBadge?: boolean;
}

const CATEGORIES: ArenaCategory[] = [
  {
    id: 'technical',
    title: 'TECHNICAL',
    highlights: ['24-Hr Hackathon', 'Robo Sprint', 'Paper Pitch', 'Code Relay'],
    venue: 'Main Engineering Block',
    details:
      'Rapid prototyping sprints, autonomous bot battles, UI/UX showdowns, and technical symposium challenges.',
    hasBadge: true,
  },
  {
    id: 'non-technical',
    title: 'NON-TECHNICAL',
    highlights: ['Treasure Hunt', 'Quiz Arena', 'Snap Quest', 'E-Sports'],
    venue: 'Central Courtyard & Seminar Halls',
    details:
      'Campus-wide mystery trails, pop-culture & trivia face-offs, reel challenges, and tactical gaming brackets.',
  },
  {
    id: 'cultural',
    title: 'CULTURAL',
    highlights: ['Group Dance', 'Battle of Bands', 'Fashion Walk', 'Solo Singing'],
    venue: 'Open Air Auditorium',
    details:
      'High-voltage choreography, live campus bands, runway showcases, and theatrical spotlight performances.',
  },
  {
    id: 'sports',
    title: 'SPORTS',
    highlights: ['5s Futsal', 'Box Cricket', 'Volleyball', 'Track Relay'],
    venue: 'KIT Athletics Ground',
    details:
      'Knockout turf tournaments, floodlit box cricket matches, court rivalries, and campus track finals.',
  },
];

const EVENT_LETTERS = 'EVENTS'.split('');

interface EventsSectionProps {
  paused?: boolean;
}

export function EventsSection({ paused = false }: EventsSectionProps) {
  const [selected, setSelected] = useState<ArenaCategory | null>(null);
  const [rolled, setRolled] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();

  useGSAP(
    () => {
      if (reduced || paused || !sectionRef.current) return;
      let resetTimer: number | null = null;

      const trigger = ScrollTrigger.create({
        trigger: '.events-header',
        start: 'top 82%',
        once: true,
        onEnter: () => {
          setRolled(true);
          resetTimer = window.setTimeout(() => setRolled(false), 1100);
        },
      });

      return () => {
        trigger.kill();
        if (resetTimer !== null) window.clearTimeout(resetTimer);
      };
    },
    { scope: sectionRef, dependencies: [reduced, paused], revertOnUpdate: true },
  );

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected]);

  return (
    <section
      id="events"
      ref={sectionRef}
      className="events-section"
      aria-label="Events categories"
    >
      <div className="events-scallop-edge" aria-hidden="true" />

      <div className="events-container">
        <img
          className="events-hero-bust"
          src="/media/event-hero-bust.png"
          alt=""
          aria-hidden="true"
          loading="lazy"
        />

        <header className="events-header">
          <h2
            className={`events-title${rolled ? ' is-rolled' : ''}`}
            tabIndex={0}
            aria-label="EVENTS"
          >
            {EVENT_LETTERS.map((char, i) => (
              <span
                className="roll-char"
                key={`${char}-${i}`}
                style={{ '--char-i': i } as CSSProperties}
                aria-hidden="true"
              >
                <span className="roll-track">
                  <span className="roll-face roll-face--top">{char}</span>
                  <span className="roll-face roll-face--bot">{char}</span>
                </span>
              </span>
            ))}
          </h2>
        </header>

        <div className="events-row">
          {CATEGORIES.map((cat) => (
            <article className="event-arena-card" key={cat.id}>
              {cat.hasBadge && (
                <div className="event-card-badge-wrap" aria-hidden="true">
                  <img
                    className="event-card-badge"
                    src="/media/event-badge.png"
                    alt=""
                    loading="lazy"
                  />
                </div>
              )}

              <div className="event-card-art-layer" aria-hidden="true">
                <img
                  className="event-corner-web event-corner-web--top-right"
                  src="/media/event-corner-web.png"
                  alt=""
                  loading="lazy"
                />
                <img
                  className="event-corner-web event-corner-web--bottom-left"
                  src="/media/event-corner-web.png"
                  alt=""
                  loading="lazy"
                />
              </div>

              <h3>{cat.title}</h3>
              <div className="event-card-foot">
                <MagneticButton onClick={() => setSelected(cat)}>
                  Explore <span aria-hidden="true">→</span>
                </MagneticButton>
              </div>
            </article>
          ))}
        </div>

        <div className="events-footer-ctas">
          <MagneticButton href="/#passes">
            Get the pass <span aria-hidden="true">→</span>
          </MagneticButton>
          <MagneticButton href="/" variant="secondary">
            Back to home
          </MagneticButton>
        </div>
      </div>

      {selected && (
        <div
          className="event-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`${selected.title} events`}
          onClick={() => setSelected(null)}
        >
          <div className="event-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="event-modal-head">
              <span>{selected.venue}</span>
              <button
                type="button"
                className="event-modal-close"
                aria-label="Close modal"
                onClick={() => setSelected(null)}
              >
                ×
              </button>
            </div>
            <h3>{selected.title}</h3>
            <p>{selected.details}</p>
            <ul className="event-modal-list">
              {selected.highlights.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <div className="event-modal-actions">
              <MagneticButton href="/#passes" onClick={() => setSelected(null)}>
                Get your pass <span aria-hidden="true">→</span>
              </MagneticButton>
              <MagneticButton variant="secondary" onClick={() => setSelected(null)}>
                Back to events
              </MagneticButton>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
