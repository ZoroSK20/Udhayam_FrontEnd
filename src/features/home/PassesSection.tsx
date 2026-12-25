import { useRef, useState, type CSSProperties } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { MagneticButton } from '../../components/ui/MagneticButton';
import './passes.css';

gsap.registerPlugin(ScrollTrigger);

interface PassTier {
  id: 'black' | 'red' | 'white';
  badge: string;
  title: string;
  price: string;
  stubCode: string;
  ticketImage: string;
  description: string;
  perks: string[];
  featured?: boolean;
  highlightNote?: string;
}

const PASS_TIERS: PassTier[] = [
  {
    id: 'black',
    badge: 'STARTER ENTRY',
    title: 'Black Pass',
    price: '₹100',
    stubCode: '₹100',
    ticketImage: '/media/pass-black.png',
    description:
      'One-day campus access built for spectators, carnival explorers, and open-stage enthusiasts.',
    perks: [
      'Valid for 1 Full Fest Day',
      'Main Grounds & Carnival Access',
      'Instant Digital QR Check-In',
    ],
  },
  {
    id: 'red',
    badge: 'ARENA ACCESS',
    title: 'Red Pass',
    price: '₹300',
    stubCode: '₹300',
    ticketImage: '/media/pass-red.png',
    description:
      'Competitive event entry unlocking technical contests, workshops, and non-technical showcases.',
    perks: [
      'All Technical & Non-Tech Arenas',
      'Workshops & Expo Entry',
      'Official Fest Participant Kit',
    ],
  },
  {
    id: 'white',
    badge: 'ALL-ACCESS VIP',
    title: 'White Pass',
    price: '₹500',
    stubCode: '₹500',
    ticketImage: '/media/pass-white.png',
    description:
      'The complete two-day Udhayam experience covering every arena plus live celebrity pro-show nights.',
    perks: [
      'Full 2 Days + Live Concert Nights',
      'Priority Access to All 4 Arenas',
      'Exclusive Front-Stage & Merch Pack',
    ],
    featured: true,
    highlightNote: 'Best Value',
  },
];

const PASS_HEADING_CHARS = 'GET YOUR PASS'.split('');

interface PassesSectionProps {
  paused?: boolean;
}

export function PassesSection({ paused = false }: PassesSectionProps) {
  const [selected, setSelected] = useState<PassTier | null>(null);
  const [titleRolled, setTitleRolled] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();

  const animate = !reduced && !paused;

  useGSAP(
    () => {
      if (!animate || !sectionRef.current) return;
      let resetTimer: number | null = null;

      const trigger = ScrollTrigger.create({
        trigger: '.passes-header',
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

  return (
    <section
      id="passes"
      ref={sectionRef}
      className="passes-section"
      aria-label="Get your pass"
    >
      <div className="passes-scallop-edge" aria-hidden="true" />
      <div className="passes-container">
        <header className="passes-header">
          <p className="passes-eyebrow">UDHAYAM 2027 · OFFICIAL ENTRY</p>
          <h2
            className={`passes-title${titleRolled ? ' is-rolled' : ''}`}
            tabIndex={0}
            aria-label="GET YOUR PASS"
          >
            {PASS_HEADING_CHARS.map((char, i) =>
              char === ' ' ? (
                <span className="p-roll-space" key={`space-${i}`} aria-hidden="true" />
              ) : (
                <span
                  className="p-roll-char"
                  key={`${char}-${i}`}
                  style={{ '--char-i': i } as CSSProperties}
                  aria-hidden="true"
                >
                  <span className="p-roll-track">
                    <span className="p-roll-face p-roll-face--top">{char}</span>
                    <span className="p-roll-face p-roll-face--bot">{char}</span>
                  </span>
                </span>
              ),
            )}
          </h2>
        </header>

        <div className="passes-grid">
          {PASS_TIERS.map((tier) => (
            <article
              key={tier.id}
              className={`pass-card${tier.featured ? ' pass-card--featured' : ''}`}
            >
              {tier.featured && (
                <span className="pass-featured-badge">★ MOST POPULAR · ALL-ACCESS</span>
              )}

              <div>
                <div className="pass-ticket-frame">
                  <img
                    className="pass-ticket-img"
                    src={tier.ticketImage}
                    alt={`${tier.title} ticket preview (${tier.price})`}
                    loading="lazy"
                  />
                  <span
                    className={`pass-ticket-stub pass-ticket-stub--${tier.id}`}
                    aria-hidden="true"
                  >
                    {tier.stubCode}
                  </span>
                </div>

                <div className="pass-meta-row">
                  <span className="pass-tier-tag">{tier.badge}</span>
                  {tier.highlightNote && (
                    <span className="pass-badge-note">{tier.highlightNote}</span>
                  )}
                </div>

                <h3 className="pass-name">{tier.title}</h3>

                <p className="pass-section-label">DESCRIPTION</p>
                <p className="pass-desc">{tier.description}</p>

                <p className="pass-section-label">PERKS &amp; BENEFITS</p>
                <ul className="pass-perks">
                  {tier.perks.map((perk) => (
                    <li key={perk}>
                      <span className="pass-check" aria-hidden="true">
                        ✓
                      </span>
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pass-footer">
                <div className="pass-price-block">
                  <span className="pass-price-label">PRICE</span>
                  <span className="pass-price-val">{tier.price}</span>
                </div>

                <MagneticButton onClick={() => setSelected(tier)}>
                  {tier.featured ? 'Get All-Access' : 'Buy Pass'}{' '}
                  <span aria-hidden="true">→</span>
                </MagneticButton>
              </div>
            </article>
          ))}
        </div>
      </div>

      {selected && (
        <div
          className="pass-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`${selected.title} registration`}
          onClick={() => setSelected(null)}
        >
          <div className="pass-modal" onClick={(e) => e.stopPropagation()}>
            <div className="pass-modal-head">
              <h3>{selected.title}</h3>
              <button
                type="button"
                className="pass-modal-close"
                aria-label="Close pass modal"
                onClick={() => setSelected(null)}
              >
                ×
              </button>
            </div>
            <img
              className="pass-modal-ticket"
              src={selected.ticketImage}
              alt={`${selected.title} ticket`}
            />
            <p className="pass-modal-price">{selected.price}</p>
            <p className="pass-modal-body">{selected.description}</p>
            <div className="pass-modal-actions">
              <MagneticButton onClick={() => setSelected(null)}>
                Done <span aria-hidden="true">→</span>
              </MagneticButton>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
