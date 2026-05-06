import { Canvas, useFrame } from '@react-three/fiber';
import { motion, useMotionValueEvent, useReducedMotion } from 'framer-motion';
import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';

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
  const blocks = ['grass', 'stone', 'ore', 'lava'];

  useMotionValueEvent(progress, 'change', (latest) => {
    setLevel(Math.min(4, Math.max(1, Math.floor(latest * 4) + 1)));
  });

  return (
    <aside className="scroll-hud" aria-label="Biome progress meter">
      <div className="hud-sky" aria-hidden="true">
        <span className="hud-sun" />
        <span className="hud-moon" />
      </div>
      <div className="hud-avatar" aria-hidden="true">
        <span className="avatar-head" />
        <span className="avatar-body" />
        <span className="avatar-arm left" />
        <span className="avatar-arm right" />
        <span className="avatar-leg left" />
        <span className="avatar-leg right" />
      </div>
      <span className="hud-label">biome</span>
      <div className="hud-track" aria-hidden="true">
        <motion.span style={{ scaleY: progress }} />
      </div>
      <div className="hud-dots">
        {blocks.map((block, index) => (
          <span key={block} className={`${block} ${index + 1 <= level ? 'active' : ''}`} />
        ))}
      </div>
    </aside>
  );
}

const mineBlocks = [
  { type: 'grass', label: 'grass', points: 1 },
  { type: 'stone', label: 'stone', points: 2 },
  { type: 'diamond', label: 'diamond', points: 4 },
  { type: 'lava', label: 'lava', points: -3 },
];

export function MineTapGame() {
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [active, setActive] = useState(2);

  function hitBlock(index) {
    const block = mineBlocks[index];
    const nextActive = (index + 1 + Math.floor(Math.random() * (mineBlocks.length - 1))) % mineBlocks.length;

    if (index !== active) {
      setStreak(0);
      return;
    }

    setActive(nextActive);
    if (block.points < 0) {
      setStreak(0);
      setScore((value) => Math.max(0, value + block.points));
      return;
    }

    setStreak((value) => value + 1);
    setScore((value) => value + block.points + Math.floor(streak / 3));
  }

  return (
    <Reveal className="mini-game mining-game" delay={0.05}>
      <div className="mini-game-top">
        <span className="section-label">Mine rush</span>
        <strong>{score}</strong>
      </div>
      <div className="mine-grid" aria-label="Mine blocks game">
        {mineBlocks.map((block, index) => (
          <button
            key={block.type}
            type="button"
            className={`mine-block ${block.type} ${index === active ? 'is-active' : ''}`}
            onClick={() => hitBlock(index)}
            aria-label={`Mine ${block.label}`}
          >
            <span />
          </button>
        ))}
      </div>
      <p>Hit glowing blocks, skip lava, build the streak.</p>
      <div className="streak-meter" aria-label={`Streak ${streak}`}>
        {Array.from({ length: 6 }, (_, index) => (
          <span key={index} className={index < Math.min(streak, 6) ? 'active' : ''} />
        ))}
      </div>
    </Reveal>
  );
}

const gardenBlocks = [
  [-1.25, -1.1, 'grass'],
  [0, -1.18, 'moss'],
  [1.25, -1.08, 'grass'],
  [-1.32, 0, 'stone'],
  [0, 0, 'ore'],
  [1.32, 0.05, 'moss'],
  [-1.15, 1.12, 'grass'],
  [0.08, 1.05, 'stone'],
  [1.22, 1.16, 'ore'],
].map(([x, z, type], index) => ({ id: index, x, z, type }));

function GardenBlock({ block, grown, onGrow }) {
  const ref = useRef(null);
  const targetHeight = grown ? (block.type === 'ore' ? 1.35 : 1.05) : 0.42;
  const palette = {
    grass: ['#43d66c', '#1c7d42', '#5d3d26'],
    moss: ['#81ef8a', '#2d9f5c', '#40583e'],
    stone: ['#a9b0ba', '#656f7b', '#353f4b'],
    ore: ['#82ffff', '#24dff4', '#4d5864'],
  };
  const [top, glow, base] = palette[block.type];

  useFrame((state, delta) => {
    if (!ref.current) return;
    ref.current.scale.y = THREE.MathUtils.damp(ref.current.scale.y, targetHeight, 9, delta);
    ref.current.position.y = ref.current.scale.y * 0.34 - 0.18;
    ref.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.45 + block.id) * 0.025;
  });

  return (
    <mesh
      ref={ref}
      position={[block.x, 0, block.z]}
      scale={[0.78, 0.42, 0.78]}
      castShadow
      receiveShadow
      onClick={(event) => {
        event.stopPropagation();
        onGrow(block.id);
      }}
    >
      <boxGeometry args={[1, 1, 1]} />
      <meshPhysicalMaterial
        color={grown ? top : base}
        emissive={grown ? glow : '#000000'}
        emissiveIntensity={grown ? 0.42 : 0}
        roughness={0.42}
        clearcoat={0.28}
      />
    </mesh>
  );
}

function GardenScene({ grownBlocks, onGrow }) {
  const group = useRef(null);
  const wisp = useRef(null);
  const grown = useMemo(() => new Set(grownBlocks), [grownBlocks]);

  useFrame((state) => {
    if (!group.current) return;
    group.current.rotation.y = -0.58 + Math.sin(state.clock.elapsedTime * 0.18) * 0.05;
    group.current.position.y = Math.sin(state.clock.elapsedTime * 0.7) * 0.035;

    if (wisp.current) {
      wisp.current.position.x = Math.sin(state.clock.elapsedTime * 0.9) * 1.45;
      wisp.current.position.y = 1.15 + Math.sin(state.clock.elapsedTime * 1.4) * 0.22;
      wisp.current.position.z = Math.cos(state.clock.elapsedTime * 0.7) * 1.2;
      wisp.current.rotation.y = state.clock.elapsedTime * 0.8;
    }
  });

  return (
    <>
      <ambientLight intensity={0.72} />
      <directionalLight castShadow color="#eaffff" intensity={2.3} position={[4, 5, 3]} />
      <pointLight color="#58f5ff" intensity={5.5} distance={5} position={[0, 2.2, 1.4]} />
      <group ref={group}>
        <mesh position={[0, -0.42, 0]} receiveShadow>
          <boxGeometry args={[4.7, 0.34, 4.5]} />
          <meshPhysicalMaterial color="#2b593c" roughness={0.7} clearcoat={0.08} />
        </mesh>
        {gardenBlocks.map((block) => (
          <GardenBlock key={block.id} block={block} grown={grown.has(block.id)} onGrow={onGrow} />
        ))}
        <group ref={wisp}>
          <mesh castShadow>
            <boxGeometry args={[0.22, 0.22, 0.22]} />
            <meshPhysicalMaterial color="#fff6b8" emissive="#ffdf6e" emissiveIntensity={1.9} roughness={0.18} clearcoat={0.7} />
          </mesh>
          <mesh position={[0.28, 0.03, 0]} scale={[0.42, 0.08, 0.2]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshPhysicalMaterial color="#58f5ff" emissive="#58f5ff" emissiveIntensity={1.2} transparent opacity={0.72} />
          </mesh>
          <mesh position={[-0.28, 0.03, 0]} scale={[0.42, 0.08, 0.2]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshPhysicalMaterial color="#58f5ff" emissive="#58f5ff" emissiveIntensity={1.2} transparent opacity={0.72} />
          </mesh>
        </group>
      </group>
    </>
  );
}

export function VoxelGardenGame() {
  const [grownBlocks, setGrownBlocks] = useState([]);
  const score = grownBlocks.length;

  function growBlock(id) {
    setGrownBlocks((current) => (current.includes(id) ? current.filter((blockId) => blockId !== id) : [...current, id]));
  }

  function resetGarden() {
    setGrownBlocks([]);
  }

  return (
    <Reveal className="mini-game voxel-garden-game" delay={0.12}>
      <div className="mini-game-top">
        <span className="section-label">Voxel garden</span>
        <button type="button" onClick={resetGarden}>reset</button>
      </div>
      <div className="voxel-garden-canvas" aria-label="Playable 3D voxel garden">
        <Canvas
          shadows
          dpr={[1, 1.5]}
          camera={{ position: [4.2, 3.6, 5.1], fov: 42 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          onCreated={({ gl }) => {
            gl.toneMapping = THREE.ACESFilmicToneMapping;
            gl.outputColorSpace = THREE.SRGBColorSpace;
          }}
        >
          <GardenScene grownBlocks={grownBlocks} onGrow={growBlock} />
        </Canvas>
      </div>
      <p>{score === gardenBlocks.length ? 'Garden complete. Tap blocks again to sculpt it.' : `${score}/${gardenBlocks.length} blocks grown. Tap the 3D cubes.`}</p>
    </Reveal>
  );
}
