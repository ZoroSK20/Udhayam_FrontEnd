export function HeroArtwork() {
  return (
    <div className="hero-artwork" aria-hidden="true">
      <img
        className="hero-bg"
        src="/media/hero-bg.png"
        alt=""
        decoding="sync"
      />
      <img
        className="hero-hand hero-hand--left"
        src="/media/hero-hand-left.png"
        alt=""
        decoding="sync"
      />
      <img
        className="hero-hand hero-hand--right"
        src="/media/hero-hand-right.png"
        alt=""
        decoding="sync"
      />
    </div>
  );
}
