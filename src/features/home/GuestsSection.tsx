import { useRef, useState, type CSSProperties } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { MagneticButton } from '../../components/ui/MagneticButton';
import './guests.css';

gsap.registerPlugin(ScrollTrigger);

interface MysteryGuest {
  id: string;
  slot: string;
  label: string;
  clues: string[];
  revealNote: string;
}

const MYSTERY_GUESTS: MysteryGuest[] = [
  {
    id: 'guest-1',
    slot: '01',
    label: 'GUESS THE GUEST',
    clues: [
      'Known for chart-topping stage anthems',
      'Millions of streams across South India',
      'Live concert night headliner',
    ],
    revealNote: 'Identity drops soon',
  },
  {
    id: 'guest-2',
    slot: '02',
    label: 'GUESS THE GUEST',
    clues: [
      'Iconic voice from the big screen',
      'Beloved campus crowd favorite',
      'Special Day 1 spotlight appearance',
    ],
    revealNote: 'Identity drops soon',
  },
  {
    id: 'guest-3',
    slot: '03',
    label: 'GUESS THE GUEST',
    clues: [
      'High-energy festival DJ & producer',
      'Famous for electrifying finale drops',
      'Closing night arena takeover',
    ],
    revealNote: 'Identity drops soon',
  },
];

const GUEST_LETTERS = 'GUESTS'.split('');

function MysterySilhouette({ index }: { index: number }) {
  return (
    <svg className="guest-silhouette-svg" viewBox="0 0 120 120" fill="none" aria-hidden="true">
      {/* Original mystery silhouette portrait */}
      <circle cx="60" cy="60" r="48" fill="var(--color-black)" />
      <circle cx="60" cy="44" r="17" fill="var(--color-event-red)" />
      <path
        d="M26 98 C28 74 42 66 60 66 C78 66 92 74 94 98"
        fill="var(--color-event-red)"
      />
      {index === 0 && (
        <path
          d="M84 32 L92 32 M88 28 L88 46"
          stroke="var(--color-event-accent)"
          strokeWidth="3"
          strokeLinecap="round"
        />
      )}
      {index === 1 && (
        <polygon
          points="90,26 93,33 100,33 94,37 96,44 90,40 84,44 86,37 80,33 87,33"
          fill="var(--color-event-accent)"
        />
      )}
      {index === 2 && (
        <path
          d="M41 44 C41 31 79 31 79 44"
          stroke="var(--color-event-accent)"
          strokeWidth="4"
          strokeLinecap="round"
        />
      )}
      <text
        x="60"
        y="66"
        textAnchor="middle"
        fill="var(--color-event-cream)"
        fontFamily="var(--font-card)"
        fontSize="44"
      >
        ?
      </text>
    </svg>
  );
}

interface GuestsSectionProps {
  paused?: boolean;
}

export function GuestsSection({ paused = false }: GuestsSectionProps) {
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [titleRolled, setTitleRolled] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();

  const animate = !reduced && !paused;

  useGSAP(
    () => {
      if (!animate || !sectionRef.current) return;
      let resetTimer: number | null = null;

      const trigger = ScrollTrigger.create({
        trigger: '.guests-header',
        start: 'top 82%',
        once: true,
        onEnter: () => {
          setTitleRolled(true);
          resetTimer = window.setTimeout(() => setTitleRolled(false), 1150);
        },
      });

      return () => {
        trigger.kill();
        if (resetTimer !== null) window.clearTimeout(resetTimer);
      };
    },
    { scope: sectionRef, dependencies: [animate], revertOnUpdate: true },
  );

  const toggleCard = (id: string) => {
    setRevealed((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section
      id="guests"
      ref={sectionRef}
      className="guests-section"
      aria-label="Guess the guests"
    >
      <div className="guests-container">
        <header className="guests-header">
          <h2
            className={`guests-title${titleRolled ? ' is-rolled' : ''}`}
            tabIndex={0}
            aria-label="GUESTS"
          >
            {GUEST_LETTERS.map((char, i) => (
              <span
                className="g-roll-char"
                key={`${char}-${i}`}
                style={{ '--char-i': i } as CSSProperties}
                aria-hidden="true"
              >
                <span className="g-roll-track">
                  <span className="g-roll-face g-roll-face--top">{char}</span>
                  <span className="g-roll-face g-roll-face--bot">{char}</span>
                </span>
              </span>
            ))}
          </h2>
          <p className="guests-subtitle">GUESS THE GUEST</p>
        </header>

        <div className="guests-row">
          {MYSTERY_GUESTS.map((guest, idx) => {
            const isOpen = Boolean(revealed[guest.id]);
            return (
              <article
                className={`guest-mystery-card${isOpen ? ' is-revealed' : ''}`}
                key={guest.id}
              >
                <div className="guest-card-art-layer" aria-hidden="true">
                  <img
                    className="guest-corner-web guest-corner-web--top-right"
                    src="/media/event-corner-web.png"
                    alt=""
                    loading="lazy"
                  />
                  <img
                    className="guest-corner-web guest-corner-web--bottom-left"
                    src="/media/event-corner-web.png"
                    alt=""
                    loading="lazy"
                  />
                </div>

                <span className="guest-slot-pill">GUEST {guest.slot}</span>

                {!isOpen ? (
                  <div className="guest-front-body">
                    <MysterySilhouette index={idx} />
                    <h3>{guest.label}</h3>
                  </div>
                ) : (
                  <div className="guest-clue-body">
                    <h3>CLUES</h3>
                    <ul>
                      {guest.clues.map((clue) => (
                        <li key={clue}>{clue}</li>
                      ))}
                    </ul>
                    <span className="guest-reveal-note">{guest.revealNote}</span>
                  </div>
                )}

                <div className="guest-card-foot">
                  <MagneticButton onClick={() => toggleCard(guest.id)}>
                    {isOpen ? (
                      <>
                        Hide clues <span aria-hidden="true">←</span>
                      </>
                    ) : (
                      <>
                        Guess now <span aria-hidden="true">→</span>
                      </>
                    )}
                  </MagneticButton>
                </div>
              </article>
            );
          })}
        </div>

        <div className="guests-footer-cta">
          <MagneticButton href="#passes">
            Register now <span aria-hidden="true">→</span>
          </MagneticButton>
        </div>
      </div>
    </section>
  );
}
