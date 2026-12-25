import './newspaper.css';

function HeraldCrest() {
  return (
    <svg className="paper-crest-svg" viewBox="0 0 120 100" fill="none" aria-hidden="true">
      <circle cx="60" cy="50" r="36" stroke="currentColor" strokeWidth="2.5" strokeDasharray="5 4" />
      <circle cx="60" cy="50" r="29" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M32 58 L76 30 L84 44 L40 68 Z"
        fill="var(--color-fire)"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <ellipse
        cx="81"
        cy="37"
        rx="6"
        ry="12"
        transform="rotate(-30 81 37)"
        fill="var(--color-pure-white)"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M42 66 L36 78 L46 76 L50 63"
        fill="var(--color-pure-white)"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <polygon
        points="60,12 63,20 71,20 65,25 67,33 60,28 53,33 55,25 49,20 57,20"
        fill="var(--color-fire)"
      />
    </svg>
  );
}

export function NewspaperSection() {
  return (
    <section className="newspaper-section" aria-label="The Daily Udhayam front page">
      <article className="newspaper-sheet">
        {/* Compact Top Ear-Boxes */}
        <div className="paper-ears">
          <div className="paper-ear">
            <div className="paper-ear-body">
              <span>Campus Reacts to</span>
              <strong>ROOFTOP ACROBAT SIGHTING</strong>
            </div>
            <div className="paper-ear-bar">EDITION: STAGE 1</div>
          </div>

          <div className="paper-ear">
            <div className="paper-ear-body">
              <span>Pass Rush:</span>
              <strong>ALL EVENTS FILLING FAST!</strong>
            </div>
            <div className="paper-ear-bar">KIT · COIMBATORE</div>
          </div>
        </div>

        {/* Masthead */}
        <header className="paper-masthead">
          <span className="paper-masthead-word">DAILY</span>
          <div className="paper-masthead-badge">
            <HeraldCrest />
          </div>
          <span className="paper-masthead-word">UDHAYAM</span>
        </header>

        {/* Dateline Strip */}
        <div className="paper-dateline">
          <span>MORNING FINAL · FEB 20, 2027 · COIMBATORE</span>
          <span>COIMBATORE&apos;S CULTURAL CHRONICLE · VOL. XXVII</span>
        </div>

        {/* Tabloid Headline */}
        <div className="paper-lead">
          <div className="paper-lead-top">
            <div className="paper-stamp">
              <span>ONLY IN</span>
              <strong>THE UDHAYAM</strong>
            </div>
            <h2 className="paper-headline">
              <span>KIT WATCHES:</span> MASKED LEAP STUNS CAMPUS!
            </h2>
          </div>
        </div>

        {/* Compact Half-Height Front-Page Body: Photo + Print Columns Side-by-Side */}
        <div className="paper-body-grid">
          <figure className="paper-photo-frame">
            <img
              src="/media/newspaper-hero.jpg"
              alt="Masked urban parkour acrobat leaping across sunlit buildings above campus"
              loading="lazy"
            />
            <figcaption className="paper-caption">
              <span>EXCLUSIVE CAPTURE ABOVE MAIN BLOCK</span>
              <span>KIT PRESS CORPS</span>
            </figcaption>
          </figure>

          <div className="paper-editorial">
            <h3 className="paper-subhead">
              Acrobat spotted mid-swing ahead of Udhayam&apos;s grand festival launch
            </h3>
            <div className="paper-columns">
              <p className="paper-dropcap">
                Coimbatore early risers across the KIT campus were left stunned yesterday as a crimson-clad acrobat swept across the skyline ahead of Udhayam&apos;s opening countdown.
              </p>
              <p>
                Organizers confirmed main-stage lighting rigs, department arenas, and night-show sound checks are locked in as teams arrive from across Tamil Nadu for February 20.
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Red Tabloid Banner */}
        <footer className="paper-footer-banner">
          EXCLUSIVE STORY &amp; MORE PHOTOS: UDHAYAM 2027 FEST EDITION
        </footer>
      </article>
    </section>
  );
}
