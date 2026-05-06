import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Float, Sparkles } from '@react-three/drei';
import { Suspense, useMemo, useRef } from 'react';
import * as THREE from 'three';

const baseVertexShader = `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const portalFragmentShader = `
  uniform float uTime;
  uniform float uScroll;
  uniform float uJuice;
  varying vec2 vUv;

  float ring(vec2 uv, float radius, float width) {
    float d = length(uv - 0.5);
    return smoothstep(radius, radius - width, d) - smoothstep(radius - width, radius - width - 0.04, d);
  }

  void main() {
    vec2 p = vUv - 0.5;
    float radius = length(p);
    float angle = atan(p.y, p.x);
    float vortex = sin(angle * (7.0 + uScroll * 5.0) + uTime * (2.2 + uJuice) + radius * 22.0);
    float core = smoothstep(0.52, 0.05, radius);
    vec3 deep = vec3(0.02, 0.05, 0.16);
    vec3 aqua = vec3(0.08, 0.94, 1.0);
    vec3 ember = vec3(1.0, 0.35, 0.08);
    vec3 color = mix(deep, aqua, core * (0.68 + vortex * 0.28));
    color += ember * ring(vUv, 0.45, 0.09) * (0.8 + uScroll * 0.75);
    color += aqua * pow(1.0 - radius, 4.0) * (0.7 + uJuice * 0.35);
    gl_FragColor = vec4(color, smoothstep(0.54, 0.42, radius) * 0.92);
  }
`;

const lavaFragmentShader = `
  uniform float uTime;
  uniform float uScroll;
  varying vec2 vUv;

  void main() {
    float stream = sin(vUv.y * 18.0 - uTime * (3.6 + uScroll * 2.4)) * 0.5 + 0.5;
    float crack = step(0.73, sin(vUv.x * 24.0 + vUv.y * 9.0 + uTime * 1.7));
    vec3 base = mix(vec3(0.17, 0.03, 0.01), vec3(1.0, 0.25, 0.04), stream);
    vec3 hot = vec3(1.0, 0.83, 0.24) * crack * (0.42 + uScroll * 0.45);
    gl_FragColor = vec4(base + hot, 0.86);
  }
`;

function seededNoise(x, z, y = 1) {
  return Math.abs(Math.sin(x * 12.9898 + z * 78.233 + y * 37.719) * 43758.5453 % 1);
}

function VoxelBlock({ color, emissive = '#000000', emissiveIntensity = 0, position, scale = 1, metalness = 0.05, roughness = 0.45 }) {
  return (
    <mesh position={position} scale={scale} castShadow receiveShadow>
      <boxGeometry args={[0.72, 0.72, 0.72]} />
      <meshPhysicalMaterial
        color={color}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
        metalness={metalness}
        roughness={roughness}
        clearcoat={0.52}
        clearcoatRoughness={0.2}
      />
    </mesh>
  );
}

function Island() {
  const blocks = useMemo(() => {
    const generated = [];

    for (let x = -4; x <= 4; x += 1) {
      for (let z = -4; z <= 4; z += 1) {
        const distance = Math.abs(x) + Math.abs(z) * 0.88;
        const noise = seededNoise(x, z);

        if (distance < 6.2 && noise > 0.07) {
          const yLift = noise > 0.72 ? 0.16 : 0;
          const isOre = noise > 0.83 && Math.abs(x) + Math.abs(z) > 2.5;
          generated.push({
            key: `top-${x}-${z}`,
            position: [x * 0.74, yLift, z * 0.74],
            color: isOre ? '#23f4ff' : noise > 0.54 ? '#40e48a' : '#276f57',
            emissive: isOre ? '#11e8ff' : '#03150d',
            emissiveIntensity: isOre ? 1.25 : 0.04,
            metalness: isOre ? 0.32 : 0.03,
            roughness: isOre ? 0.18 : 0.48,
          });

          const depth = distance < 2.5 ? 4 : distance < 4.6 ? 3 : 2;
          for (let y = 1; y <= depth; y += 1) {
            const taper = seededNoise(x, z, y);
            if (taper + y * 0.08 > 0.22) {
              generated.push({
                key: `stone-${x}-${z}-${y}`,
                position: [x * 0.74, -y * 0.69 + yLift, z * 0.74],
                color: taper > 0.72 ? '#3b4a6a' : '#202b40',
                emissive: taper > 0.9 ? '#ff6a22' : '#000000',
                emissiveIntensity: taper > 0.9 ? 0.85 : 0,
                metalness: 0.08,
                roughness: 0.55,
              });
            }
          }
        }
      }
    }

    return generated;
  }, []);

  return (
    <group rotation={[0, -0.18, 0]}>
      {blocks.map(({ key, ...block }) => (
        <VoxelBlock key={key} {...block} />
      ))}
      <VoxelTree position={[-1.8, 0.38, -1.65]} />
      <VoxelTree position={[2.15, 0.42, 1.1]} />
    </group>
  );
}

function VoxelTree({ position }) {
  const leaves = [
    [-0.55, 1.22, 0],
    [0, 1.22, 0],
    [0.55, 1.22, 0],
    [0, 1.22, -0.55],
    [0, 1.22, 0.55],
    [-0.35, 1.78, -0.35],
    [0.35, 1.78, 0.35],
    [0, 2.16, 0],
  ];

  return (
    <group position={position}>
      <VoxelBlock color="#6f3b1e" position={[0, 0.55, 0]} scale={[0.72, 1.6, 0.72]} roughness={0.68} />
      {leaves.map((leaf, index) => (
        <VoxelBlock
          key={`${leaf.join('-')}-${index}`}
          color={index % 2 ? '#2fffa3' : '#1dbb79'}
          emissive="#0cff9d"
          emissiveIntensity={index === 7 ? 0.18 : 0.08}
          position={leaf}
          scale={0.82}
          roughness={0.38}
        />
      ))}
    </group>
  );
}

function Portal({ scrollProgress, signalLive }) {
  const portalRef = useRef();
  const lavaRef = useRef();
  const ringRef = useRef();

  useFrame((state) => {
    const time = state.clock.elapsedTime;
    const scroll = scrollProgress?.get?.() ?? 0;
    const juice = signalLive ? 1 : 0.25;

    if (portalRef.current) {
      portalRef.current.uniforms.uTime.value = time;
      portalRef.current.uniforms.uScroll.value = scroll;
      portalRef.current.uniforms.uJuice.value = juice;
    }

    if (lavaRef.current) {
      lavaRef.current.uniforms.uTime.value = time;
      lavaRef.current.uniforms.uScroll.value = scroll;
    }

    if (ringRef.current) {
      ringRef.current.rotation.z = time * (0.12 + scroll * 0.16);
      ringRef.current.scale.setScalar(1 + Math.sin(time * 2.2) * 0.025 + scroll * 0.22);
    }
  });

  return (
    <group position={[0.2, 1.4, -0.25]} rotation={[0.06, -0.35, 0]}>
      <mesh ref={ringRef} castShadow>
        <torusGeometry args={[1.18, 0.055, 16, 96]} />
        <meshPhysicalMaterial color="#7bf8ff" emissive="#19f6ff" emissiveIntensity={3.2} metalness={0.85} roughness={0.12} clearcoat={1} />
      </mesh>
      <mesh>
        <circleGeometry args={[1.12, 96]} />
        <shaderMaterial
          ref={portalRef}
          transparent
          depthWrite={false}
          uniforms={{ uTime: { value: 0 }, uScroll: { value: 0 }, uJuice: { value: 1 } }}
          vertexShader={baseVertexShader}
          fragmentShader={portalFragmentShader}
        />
      </mesh>
      <mesh position={[-1.02, -1.48, 0.08]} rotation={[0, 0, -0.04]}>
        <planeGeometry args={[0.28, 2.1, 10, 40]} />
        <shaderMaterial
          ref={lavaRef}
          transparent
          depthWrite={false}
          uniforms={{ uTime: { value: 0 }, uScroll: { value: 0 } }}
          vertexShader={baseVertexShader}
          fragmentShader={lavaFragmentShader}
        />
      </mesh>
    </group>
  );
}

function CrystalCluster({ scrollProgress }) {
  const group = useRef();

  useFrame((state) => {
    const scroll = scrollProgress?.get?.() ?? 0;
    if (!group.current) return;
    group.current.rotation.y = state.clock.elapsedTime * 0.045 + Math.sin(state.clock.elapsedTime * 0.3) * 0.035 + scroll * 0.12;
    group.current.position.y = 0.1 + Math.sin(state.clock.elapsedTime * 0.9) * 0.06 + scroll * 0.22;
  });

  return (
    <group ref={group} position={[0.7, 1.08, 1.45]}>
      {[
        [0, 0, 0, 0.72],
        [0.42, -0.18, 0.08, 0.46],
        [-0.38, -0.25, 0.18, 0.42],
      ].map(([x, y, z, scale], index) => (
        <mesh key={`${x}-${z}`} position={[x, y, z]} scale={[scale * 0.62, scale * 1.25, scale * 0.62]} castShadow>
          <octahedronGeometry args={[0.55, 0]} />
          <meshPhysicalMaterial
            color={index === 0 ? '#baffff' : '#48f7ff'}
            emissive="#15f7ff"
            emissiveIntensity={2.4 - index * 0.35}
            metalness={0.25}
            roughness={0.08}
            transmission={0.15}
            thickness={0.55}
          />
        </mesh>
      ))}
      <pointLight color="#38f7ff" intensity={4.6} distance={5.5} />
    </group>
  );
}

function OrbitingShards({ scrollProgress }) {
  const group = useRef();
  const shards = useMemo(
    () =>
      Array.from({ length: 24 }, (_, index) => {
        const angle = (index / 24) * Math.PI * 2;
        const radius = 2.7 + (index % 4) * 0.18;
        return {
          angle,
          radius,
          y: -0.2 + (index % 6) * 0.25,
          color: index % 3 === 0 ? '#ff8a3d' : '#52efff',
        };
      }),
    [],
  );

  useFrame((state) => {
    const scroll = scrollProgress?.get?.() ?? 0;
    if (!group.current) return;
    group.current.rotation.y = state.clock.elapsedTime * 0.055 + scroll * 0.16;
    group.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.28) * 0.035 + scroll * 0.055;
  });

  return (
    <group ref={group}>
      {shards.map((shard, index) => (
        <mesh
          key={`${shard.angle}-${index}`}
          position={[Math.cos(shard.angle) * shard.radius, shard.y, Math.sin(shard.angle) * shard.radius]}
          rotation={[shard.angle, shard.angle * 0.7, shard.angle * 0.2]}
          scale={[0.16, 0.16 + (index % 3) * 0.05, 0.16]}
          castShadow
        >
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color={shard.color} emissive={shard.color} emissiveIntensity={0.9} roughness={0.25} />
        </mesh>
      ))}
    </group>
  );
}

function ScrollTrack({ scrollProgress }) {
  const group = useRef();
  const blocks = useMemo(
    () =>
      Array.from({ length: 18 }, (_, index) => ({
        x: -5.6 + index * 0.68,
        y: -1.65 + (index % 3) * 0.24,
        z: -2.4 + Math.sin(index * 1.7) * 0.5,
        color: index % 2 ? '#58f5ff' : '#ff7a30',
      })),
    [],
  );

  useFrame((state) => {
    const scroll = scrollProgress?.get?.() ?? 0;
    if (!group.current) return;
    group.current.position.x = THREE.MathUtils.lerp(2.5, -2.7, scroll);
    group.current.rotation.y = state.clock.elapsedTime * 0.035 + scroll * 0.18 + Math.sin(state.clock.elapsedTime * 0.24) * 0.025;
  });

  return (
    <group ref={group}>
      {blocks.map((block, index) => (
        <mesh key={`${block.x}-${index}`} position={[block.x, block.y, block.z]} scale={0.18 + (index % 4) * 0.02}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color={block.color} emissive={block.color} emissiveIntensity={1.1} roughness={0.2} />
        </mesh>
      ))}
    </group>
  );
}

function StageRig({ scrollProgress }) {
  const { camera, pointer } = useThree();

  useFrame((_, delta) => {
    const scroll = scrollProgress?.get?.() ?? 0;
    const targetX = THREE.MathUtils.lerp(7.4, 4.3, scroll) + pointer.x * 0.78;
    const targetY = THREE.MathUtils.lerp(4.65, 3.45, scroll) + pointer.y * 0.42;
    const targetZ = THREE.MathUtils.lerp(9.1, 6.6, scroll);
    camera.position.lerp(new THREE.Vector3(targetX, targetY, targetZ), Math.min(delta * 2.6, 0.08));
    camera.lookAt(THREE.MathUtils.lerp(0, -0.7, scroll), THREE.MathUtils.lerp(0.2, 0.65, scroll), 0);
  });

  return null;
}

function SceneGroup({ scrollProgress, signalLive }) {
  const group = useRef();

  useFrame((state) => {
    const scroll = scrollProgress?.get?.() ?? 0;
    const eased = THREE.MathUtils.smoothstep(scroll, 0, 1);
    if (!group.current) return;
    group.current.position.x = THREE.MathUtils.lerp(1.45, -0.95, eased);
    group.current.position.y = THREE.MathUtils.lerp(-0.38, 0.16, eased) + Math.sin(state.clock.elapsedTime * 0.8) * 0.04;
    group.current.rotation.y = -0.28 + eased * 0.62 + state.clock.elapsedTime * 0.018 + Math.sin(state.clock.elapsedTime * 0.18) * 0.025;
    group.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.22) * 0.018;
    group.current.scale.setScalar(0.82 + eased * 0.13 + Math.sin(state.clock.elapsedTime * 1.1) * 0.012);
  });

  return (
    <Float speed={0.62} rotationIntensity={0.045} floatIntensity={0.18}>
      <group ref={group}>
        <Island />
        <Portal scrollProgress={scrollProgress} signalLive={signalLive} />
        <CrystalCluster scrollProgress={scrollProgress} />
        <OrbitingShards scrollProgress={scrollProgress} />
      </group>
    </Float>
  );
}

export function VoxelStage({ scrollProgress, signalLive }) {
  return (
    <div className="stage-canvas" aria-hidden="true">
      <Canvas
        shadows={{ type: THREE.PCFShadowMap }}
        dpr={[1, 1.65]}
        camera={{ position: [7.4, 4.65, 9.1], fov: 46 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.outputColorSpace = THREE.SRGBColorSpace;
        }}
      >
        <Suspense fallback={null}>
          <ambientLight intensity={0.45} />
          <directionalLight castShadow color="#d6fbff" intensity={3.4} position={[4.5, 7, 4]} shadow-mapSize={[1536, 1536]} />
          <pointLight color="#ff7c2f" intensity={signalLive ? 5.5 : 1.6} distance={6.2} position={[-2.2, 0.7, 2.35]} />
          <pointLight color="#55f7ff" intensity={signalLive ? 4.2 : 1.2} distance={7} position={[1.2, 2.5, -1.5]} />
          <SceneGroup scrollProgress={scrollProgress} signalLive={signalLive} />
          <ScrollTrack scrollProgress={scrollProgress} />
          <Sparkles count={signalLive ? 120 : 42} speed={signalLive ? 0.45 : 0.16} size={4.2} scale={[9, 5.5, 9]} color="#7ff9ff" opacity={0.58} />
          <StageRig scrollProgress={scrollProgress} />
        </Suspense>
      </Canvas>
      <div className="stage-vignette" />
    </div>
  );
}
