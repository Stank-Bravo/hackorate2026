import { motion, useMotionValueEvent, useReducedMotion } from 'framer-motion';
import { useRef, useState } from 'react';

export function CursorPlayground({ bursts }) {
  return (
    <>
      <div className="cursor-aura" aria-hidden="true" />
      <div className="cursor-reticle" aria-hidden="true">
        <span />
      </div>
      <div className="click-bursts" aria-hidden="true">
        {bursts.map((piece) => (
          <span
            key={piece.id}
            style={{
              left: piece.x,
              top: piece.y,
              '--burst-x': `${piece.dx}px`,
              '--burst-y': `${piece.dy}px`,
            }}
          />
        ))}
      </div>
    </>
  );
}

export function Reveal({ children, className = '', delay = 0 }) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      className={className}
      initial={shouldReduceMotion ? false : { opacity: 0, y: 48, scale: 0.97, filter: 'blur(14px)' }}
      whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
      viewport={{ once: false, amount: 0.28 }}
      transition={{ duration: 0.75, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function MagneticButton({ href, children, variant = 'primary' }) {
  const ref = useRef(null);

  function handlePointerMove(event) {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    const x = event.clientX - rect.left - rect.width / 2;
    const y = event.clientY - rect.top - rect.height / 2;
    ref.current.style.setProperty('--button-x', `${x * 0.18}px`);
    ref.current.style.setProperty('--button-y', `${y * 0.18}px`);
    ref.current.style.setProperty('--shine-x', `${(event.clientX - rect.left) / rect.width * 100}%`);
  }

  function resetButton() {
    ref.current?.style.setProperty('--button-x', '0px');
    ref.current?.style.setProperty('--button-y', '0px');
  }

  return (
    <motion.a
      ref={ref}
      href={href}
      className={`magnetic-button ${variant}`}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetButton}
      whileTap={{ scale: 0.94 }}
    >
      <span>{children}</span>
    </motion.a>
  );
}

export function TiltPad({ label, action, delay = 0 }) {
  const ref = useRef(null);
  const shouldReduceMotion = useReducedMotion();

  function handlePointerMove(event) {
    if (shouldReduceMotion) return;
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    ref.current.style.setProperty('--tilt-x', `${-y * 11}deg`);
    ref.current.style.setProperty('--tilt-y', `${x * 13}deg`);
    ref.current.style.setProperty('--glow-x', `${(x + 0.5) * 100}%`);
    ref.current.style.setProperty('--glow-y', `${(y + 0.5) * 100}%`);
  }

  function resetPad() {
    ref.current?.style.setProperty('--tilt-x', '0deg');
    ref.current?.style.setProperty('--tilt-y', '0deg');
  }

  return (
    <Reveal delay={delay}>
      <motion.article
        ref={ref}
        className="tilt-pad"
        onPointerMove={handlePointerMove}
        onPointerLeave={resetPad}
        whileTap={{ scale: 0.96, rotateZ: -1.6 }}
        whileHover={shouldReduceMotion ? undefined : { y: -12 }}
        transition={{ type: 'spring', stiffness: 240, damping: 20 }}
      >
        <span className="pad-action">{action}</span>
        <strong>{label}</strong>
        <span className="pad-cube" />
        <span className="pad-ripple" />
      </motion.article>
    </Reveal>
  );
}

export function ScrollHud({ progress }) {
  const [level, setLevel] = useState(1);

  useMotionValueEvent(progress, 'change', (latest) => {
    setLevel(Math.min(4, Math.max(1, Math.floor(latest * 4) + 1)));
  });

  return (
    <aside className="scroll-hud" aria-label="Scroll combo meter">
      <span className="hud-label">combo</span>
      <div className="hud-track">
        <motion.span style={{ scaleY: progress }} />
      </div>
      <div className="hud-dots">
        {[1, 2, 3, 4].map((dot) => (
          <span key={dot} className={dot <= level ? 'active' : ''} />
        ))}
      </div>
    </aside>
  );
}
