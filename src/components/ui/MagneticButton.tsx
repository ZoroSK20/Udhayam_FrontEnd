import { useRef, type MouseEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { gsap } from 'gsap';
import { useReducedMotion } from '../../hooks/useReducedMotion';

type Props = {
  children: ReactNode;
  href?: string;
  target?: string;
  rel?: string;
  onClick?: () => void;
  variant?: 'primary' | 'secondary';
  strength?: number;
};

export function MagneticButton({
  children,
  href,
  target,
  rel,
  onClick,
  variant = 'primary',
  strength = 0.35,
}: Props) {
  const ref = useRef<HTMLAnchorElement & HTMLButtonElement>(null);
  const reduced = useReducedMotion();

  const handleMove = (e: MouseEvent<HTMLElement>) => {
    if (reduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = (e.clientX - rect.left - rect.width / 2) * strength;
    const y = (e.clientY - rect.top - rect.height / 2) * strength;
    gsap.to(ref.current, { x, y, duration: 0.4, ease: 'power3.out' });
  };

  const handleLeave = () => {
    if (!ref.current) return;
    gsap.to(ref.current, { x: 0, y: 0, duration: 0.8, ease: 'elastic.out(1, 0.4)' });
  };

  const className = `cta cta--${variant}`;

  if (href) {
    if (href.startsWith('/')) {
      return (
        <Link
          ref={ref}
          to={href}
          className={className}
          onClick={onClick}
          onMouseMove={handleMove}
          onMouseLeave={handleLeave}
        >
          {children}
        </Link>
      );
    }
    return (
      <a
        ref={ref}
        href={href}
        target={target}
        rel={rel}
        className={className}
        onClick={onClick}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
      >
        {children}
      </a>
    );
  }

  return (
    <button
      ref={ref}
      type="button"
      className={className}
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
    >
      {children}
    </button>
  );
}
