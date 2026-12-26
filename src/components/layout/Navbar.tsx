import { useState, type CSSProperties } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { MagneticButton } from '../ui/MagneticButton';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const links = [
  ['Home', '/'],
  ['Events', '/events'],
  ['Departments', '/events'],
  ['Passes', '/#passes'],
  ['Devs', '/#countdown'],
  ['Contact', '/#campus-map'],
] as const;

export function Navbar() {
  const [open, setOpen] = useState(false);
  const reduced = useReducedMotion();
  const location = useLocation();

  useGSAP(
    () => {
      if (open && !reduced) {
        gsap.fromTo(
          '.mobile-menu .nav-link',
          { opacity: 0, y: 18 },
          { opacity: 1, y: 0, duration: 0.35, stagger: 0.07 },
        );
      }
    },
    { dependencies: [open, reduced], revertOnUpdate: true },
  );

  const activeLabel =
    location.pathname === '/events' || location.hash === '#events'
      ? 'Events'
      : location.hash === '#passes' || location.hash === '#countdown'
        ? 'Passes'
        : 'Home';

  return (
    <>
      <header className="site-header site-header--hero">
        <nav className="nav" aria-label="Main navigation">
          <div className="nav-brand-wrap">
            <Link className="brand" to="/" aria-label="Udhayam home">
              U<span>.</span>
            </Link>
          </div>

          <div className="nav-links">
            {links.map(([label, path]) => {
              const isActive = label === activeLabel;
              return (
                <Link
                  key={label}
                  className={`nav-link${isActive ? ' active' : ''}`}
                  to={path}
                >
                  <span>{label}</span>
                  {isActive && <span className="nav-dot" aria-hidden="true" />}
                </Link>
              );
            })}
          </div>

          <div className="nav-actions">
            <MagneticButton href="/#passes">
              Get a pass <span aria-hidden="true">↗</span>
            </MagneticButton>
          </div>

          <button
            className="menu-toggle"
            type="button"
            aria-label="Open menu"
            aria-expanded={open}
            onClick={() => setOpen(true)}
          >
            Menu
          </button>
        </nav>
      </header>

      {open && (
        <div className="mobile-menu" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <button
            className="menu-toggle"
            type="button"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
          >
            Close
          </button>
          {links.map(([label, path], i) => (
            <Link
              key={label}
              className={`nav-link${label === activeLabel ? ' active' : ''}`}
              style={{ '--i': i } as CSSProperties}
              to={path}
              onClick={() => setOpen(false)}
            >
              {label}
            </Link>
          ))}
          <div className="mobile-actions">
            <MagneticButton href="/#passes" onClick={() => setOpen(false)}>
              Get a pass ↗
            </MagneticButton>
          </div>
        </div>
      )}
    </>
  );
}
