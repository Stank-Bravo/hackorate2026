import { motion, useScroll, useSpring, useTransform } from 'framer-motion';
import { useState } from 'react';
import {
  CursorPlayground,
  MagneticButton,
  MineTapGame,
  Reveal,
  ScrollHud,
  TiltPad,
  VoxelGardenGame,
} from './components/MicroInteractions.jsx';
import { VoxelStage } from './components/VoxelStage.jsx';

const playPads = [
  ['Glow', 'hover'],
  ['Snap', 'press'],
  ['Drift', 'scroll'],
  ['Pulse', 'repeat'],
];

const beatTiles = ['spark', 'float', 'tilt', 'blink', 'charge', 'whoosh'];

function App() {
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.35 });
  const progressScale = useTransform(smoothProgress, [0, 1], [0.03, 1]);
  const [signalLive, setSignalLive] = useState(true);
  const [bursts, setBursts] = useState([]);

  function handlePointerMove(event) {
    document.documentElement.style.setProperty('--cursor-x', `${event.clientX}px`);
    document.documentElement.style.setProperty('--cursor-y', `${event.clientY}px`);
  }

  function handlePointerDown(event) {
    const burstId = window.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
    const pieces = Array.from({ length: 10 }, (_, index) => {
      const angle = (index / 10) * Math.PI * 2;
      const distance = 34 + (index % 4) * 12;
      return {
        id: `${burstId}-${index}`,
        x: event.clientX,
        y: event.clientY,
        dx: Math.cos(angle) * distance,
        dy: Math.sin(angle) * distance,
      };
    });

    setBursts((current) => [...current, ...pieces]);
    window.setTimeout(() => {
      setBursts((current) => current.filter((piece) => !piece.id.startsWith(burstId)));
    }, 760);
  }

  return (
    <main className="site-shell" onPointerMove={handlePointerMove} onPointerDown={handlePointerDown}>
      <motion.div className="scroll-progress" style={{ scaleX: progressScale }} />
      <VoxelStage scrollProgress={scrollYProgress} signalLive={signalLive} />
      <CursorPlayground bursts={bursts} />
      <div className="noise-layer" aria-hidden="true" />

      <nav className="game-nav" aria-label="Primary navigation">
        <a className="brand-mark" href="#top" aria-label="Voxel Rift home">
          <span className="brand-cube" />
          <span>Voxel Rift</span>
        </a>
        <div className="nav-links">
          <a href="#feel">Feel</a>
          <a href="#games">Games</a>
          <a href="#motion">Motion</a>
          <a href="#portal">Portal</a>
        </div>
        <button className={signalLive ? 'signal-toggle is-live' : 'signal-toggle'} onClick={() => setSignalLive((value) => !value)}>
          <span />
          {signalLive ? 'Juice on' : 'Calm mode'}
        </button>
      </nav>

      <ScrollHud progress={smoothProgress} />

      <section id="top" className="play-section hero-section">
        <motion.div
          className="hero-copy glass-panel"
          initial={{ opacity: 0, y: 36, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="eyebrow-pill">
            <span />
            move. click. scroll. enjoy.
          </div>
          <h1>Satisfying voxel motion.</h1>
          <p>
            Less lore, more juice. Scroll the scene, click for sparks, hover the panels, and let the page feel like
            a tiny polished game menu.
          </p>
          <div className="hero-actions">
            <MagneticButton href="#feel">Start the toy</MagneticButton>
            <MagneticButton href="#portal" variant="ghost">Jump to portal</MagneticButton>
          </div>
          <div className="tap-strip" aria-label="Tiny interactive cues">
            {beatTiles.slice(0, 4).map((tile) => (
              <span key={tile}>{tile}</span>
            ))}
          </div>
        </motion.div>
      </section>

      <section id="feel" className="play-section feel-section">
        <Reveal className="section-heading">
          <span>Scroll beat 01</span>
          <h2>Small interactions, big dopamine.</h2>
        </Reveal>
        <div className="pad-grid">
          {playPads.map(([label, action], index) => (
            <TiltPad key={label} delay={index * 0.06} label={label} action={action} />
          ))}
        </div>
      </section>

      <section id="games" className="play-section games-section">
        <Reveal className="section-heading">
          <span>Playable beat</span>
          <h2>Quick block toys between scrolls.</h2>
        </Reveal>
        <div className="games-grid">
          <MineTapGame />
          <VoxelGardenGame />
        </div>
      </section>

      <section id="motion" className="play-section motion-section">
        <Reveal className="motion-card glass-panel">
          <span className="section-label">Scroll beat 02</span>
          <h2>The scene keeps playing while the page moves.</h2>
          <p>
            No fake trailer block needed. The background stage rotates, slides, brightens, and reveals the rift as
            the page scrolls, so the whole website feels like one continuous animated scene.
          </p>
          <div className="kinetic-row" aria-hidden="true">
            {beatTiles.map((tile, index) => (
              <span key={tile} style={{ '--delay': `${index * 90}ms` }}>
                {tile}
              </span>
            ))}
          </div>
        </Reveal>
        <Reveal className="orbital-toy" delay={0.08}>
          <button type="button" onClick={() => setSignalLive((value) => !value)}>
            <span>tap</span>
            juice
          </button>
          <i className="orb o1" />
          <i className="orb o2" />
          <i className="orb o3" />
          <i className="orb o4" />
        </Reveal>
      </section>

      <section id="portal" className="play-section portal-section">
        <Reveal className="portal-card glass-panel">
          <div className="css-portal" aria-hidden="true">
            <span className="ring r1" />
            <span className="ring r2" />
            <span className="ring r3" />
            <span className="portal-core" />
          </div>
          <div className="portal-copy">
            <span className="section-label">Final beat</span>
            <h2>One page. One smooth little spectacle.</h2>
            <p>
              Dark, playful, shader-heavy, and intentionally satisfying on hover, click, cursor movement, and scroll.
            </p>
            <MagneticButton href="#top">Replay the loop</MagneticButton>
          </div>
        </Reveal>
      </section>
    </main>
  );
}

export default App;
