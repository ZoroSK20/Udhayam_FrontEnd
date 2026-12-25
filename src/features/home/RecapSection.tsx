import { useRef } from 'react';
import { StickyPortalReveal } from '../../components/ui/sticky-portal-reveal';
import CylinderTunnelGallery, {
  DEFAULT_TUNNEL_IMAGES,
} from '../../components/ui/cylinder-tunnel-gallery';
import './recap.css';

interface RecapSectionProps {
  paused?: boolean;
}

const ZOOM_FRACTION = 0.34;
const TUNNEL_START = 0.3;

export function RecapSection({ paused = false }: RecapSectionProps) {
  const tunnelProgressRef = useRef(0);

  const handlePortalProgress = (p: number) => {
    const normalized = (p - TUNNEL_START) / (1 - TUNNEL_START);
    tunnelProgressRef.current = Math.max(0, Math.min(1, normalized));
  };

  return (
    <div id="recap" className="recap-section">
      <StickyPortalReveal
        word="Recap"
        letter={1}
        weight={800}
        length={4.2}
        zoomFraction={ZOOM_FRACTION}
        onProgress={handlePortalProgress}
        ground="var(--color-countdown-bg)"
        ink="var(--color-event-cream)"
        hintLabel="Scroll"
        paused={paused}
        renderBackdrop={
          <CylinderTunnelGallery
            images={DEFAULT_TUNNEL_IMAGES}
            mode="controlled"
            embedded
            progressRef={tunnelProgressRef}
            spin={1.4}
            paused={paused}
          />
        }
      />

      <section className="recap-statement" aria-label="Recap highlight">
        <p className="recap-statement__text">Two days, one unforgettable crowd.</p>
      </section>
    </div>
  );
}
