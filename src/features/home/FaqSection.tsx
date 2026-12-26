import { useRef, useState, type CSSProperties } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { MagneticButton } from '../../components/ui/MagneticButton';
import './faq.css';

gsap.registerPlugin(ScrollTrigger);

interface FaqEntry {
  id: string;
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqEntry[] = [
  {
    id: 'faq-passes',
    question: 'Which pass should I choose for Udhayam 2027?',
    answer:
      'Pick the Black Pass (₹100) for single-day general grounds & carnival access, the Red Pass (₹300) for technical workshops and arena competitions, or the White Pass (₹500) for full 2-day all-access including live pro-show concert nights.',
  },
  {
    id: 'faq-id',
    question: 'What documents do I need to bring at the campus gate?',
    answer:
      'Carry your valid college ID card along with your digital QR entry pass confirmation. Outside college participants must present an institutional ID at verification.',
  },
  {
    id: 'faq-team',
    question: 'Do all team members need their own pass for group events?',
    answer:
      'Yes — every participant entering the campus grounds or competing in team contests like the 24-Hr Hackathon, Futsal, or Group Dance must hold an active individual entry pass.',
  },
  {
    id: 'faq-upgrade',
    question: 'Can I upgrade my ₹100 or ₹300 pass to the ₹500 White Pass later?',
    answer:
      'Pass upgrades are available at the on-campus registration desk before Day 1 arena check-in closes, subject to remaining concert night capacity.',
  },
  {
    id: 'faq-proshow',
    question: 'Are concert nights and celebrity pro-shows included in all passes?',
    answer:
      'Evening celebrity pro-shows and front-stage arena access are exclusively unlocked with the White Pass (₹500).',
  },
  {
    id: 'faq-venue',
    question: 'Where is Udhayam 2027 hosted and when do gates open?',
    answer:
      'Udhayam 2027 takes place at KIT — Kalaignarkarunanidhi Institute of Technology, Coimbatore on February 20–21, 2027. Registration counters open at 8:30 AM.',
  },
];

const FAQ_LETTERS = 'FAQ'.split('');

interface FaqSectionProps {
  paused?: boolean;
}

export function FaqSection({ paused = false }: FaqSectionProps) {
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0].id);
  const [rolled, setRolled] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();

  const animate = !reduced && !paused;

  useGSAP(
    () => {
      if (!animate || !sectionRef.current) return;
      let resetTimer: number | null = null;

      const trigger = ScrollTrigger.create({
        trigger: '.faq-header',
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
    { scope: sectionRef, dependencies: [animate], revertOnUpdate: true },
  );

  const toggleItem = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <section id="faq" ref={sectionRef} className="faq-section" aria-label="Frequently asked questions">
      <div className="faq-scallop-edge" aria-hidden="true" />

      <div className="faq-container">
        <header className="faq-header">
          <p className="faq-eyebrow">GOT QUESTIONS? · UDHAYAM 2027</p>
          <h2
            className={`faq-title${rolled ? ' is-rolled' : ''}`}
            tabIndex={0}
            aria-label="FAQ"
          >
            {FAQ_LETTERS.map((char, i) => (
              <span
                className="f-roll-char"
                key={`${char}-${i}`}
                style={{ '--char-i': i } as CSSProperties}
                aria-hidden="true"
              >
                <span className="f-roll-track">
                  <span className="f-roll-face f-roll-face--top">{char}</span>
                  <span className="f-roll-face f-roll-face--bot">{char}</span>
                </span>
              </span>
            ))}
          </h2>
        </header>

        <div className="faq-list">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openId === item.id;
            const panelId = `${item.id}-panel`;
            return (
              <article className={`faq-item${isOpen ? ' is-open' : ''}`} key={item.id}>
                <button
                  type="button"
                  className="faq-trigger"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => toggleItem(item.id)}
                >
                  <span className="faq-q-left">
                    <span className="faq-num">{String(idx + 1).padStart(2, '0')}</span>
                    <span className="faq-question">{item.question}</span>
                  </span>
                  <span className="faq-plus" aria-hidden="true">
                    +
                  </span>
                </button>
                {isOpen && (
                  <div id={panelId} className="faq-panel">
                    <p className="faq-answer">{item.answer}</p>
                  </div>
                )}
              </article>
            );
          })}
        </div>

        <div className="faq-footer-cta">
          <MagneticButton href="#passes">
            Get your pass <span aria-hidden="true">→</span>
          </MagneticButton>
        </div>
      </div>
    </section>
  );
}
