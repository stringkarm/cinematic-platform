import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import {
  AdaptiveDpr,
  Environment,
  Lightformer,
  MeshReflectorMaterial,
  PerformanceMonitor,
  PerspectiveCamera,
  Sparkles,
} from '@react-three/drei';
import { Bloom, EffectComposer, Noise, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import * as THREE from 'three';
import { Seat } from '../../types';
import { CinemaSeat3D } from './CinemaSeat3D';
import { CameraController, SCREEN_CENTER } from './CameraController';
import {
  createScreenFrame,
  getAcousticTexture,
  getCarpetTexture,
  getExitSignTexture,
  getFabricBump,
  ScreenFrame,
} from './theaterTextures';

RectAreaLightUniformsLib.init();

interface CinemaTheater3DProps {
  seats: Seat[];
  selectedSeatIds: number[];
  previewSeat: Seat | null;
  resetTrigger: number;
  movieTitle?: string;
  format?: string;
  backdropUrl?: string;
  onSeatClick: (seat: Seat) => void;
}

const SCREEN_W = 18;
const SCREEN_H = 7.7;
const ROWS = 8;
const ROOM_HALF_W = 10.25;
const FLOOR_Y = -0.35;
const BOOTH = new THREE.Vector3(0, 7.2, 11.15);

/* -------------------------------------------------------------------------- */
/*  Curved projection screen with live "film" + light spill                    */
/* -------------------------------------------------------------------------- */
const ProjectionScreen: React.FC<{ movieTitle?: string; format?: string; backdropUrl?: string }> = ({
  movieTitle,
  format,
  backdropUrl,
}) => {
  const [frame, setFrame] = useState<ScreenFrame | null>(null);
  const matRef = useRef<THREE.MeshBasicMaterial>(null);
  const lightRef = useRef<THREE.RectAreaLight>(null);
  const texRef = useRef<THREE.Texture | null>(null);

  useEffect(() => {
    const cancel = createScreenFrame(
      backdropUrl,
      movieTitle || 'CINEMATIC IMAX',
      `${format || 'IMAX LASER'}  ·  DOLBY ATMOS  ·  NOW SHOWING`,
      (f) => {
        texRef.current?.dispose();
        texRef.current = f.texture;
        setFrame(f);
      }
    );
    return cancel;
  }, [backdropUrl, movieTitle, format]);

  useEffect(() => () => texRef.current?.dispose(), []);

  // Gently curved screen geometry (concave toward the audience)
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(SCREEN_W, SCREEN_H, 64, 1);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const R = 34;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      pos.setZ(i, (x * x) / (2 * R));
    }
    g.computeVertexNormals();
    return g;
  }, []);

  // Projector flicker + slow Ken-Burns drift of the frame
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const flicker = 1 + Math.sin(t * 47) * 0.006 + Math.sin(t * 2.3) * 0.02;
    if (matRef.current) {
      matRef.current.color.setScalar(1.08 * flicker);
      if (matRef.current.map) {
        const z = 0.04 + Math.sin(t * 0.08) * 0.02;
        matRef.current.map.repeat.set(1 - z, 1 - z);
        matRef.current.map.offset.set(z / 2 + Math.sin(t * 0.05) * 0.01, z / 2);
      }
    }
    if (lightRef.current) lightRef.current.intensity = 5.5 * flicker;
  });

  const spill = frame?.averageColor ?? new THREE.Color('#7d93e0');

  return (
    <group position={[SCREEN_CENTER.x, SCREEN_CENTER.y, SCREEN_CENTER.z]}>
      {/* Black velour masking frame */}
      <mesh position={[0, 0, -0.25]} receiveShadow>
        <boxGeometry args={[SCREEN_W + 1.4, SCREEN_H + 1.1, 0.3]} />
        <meshStandardMaterial color="#030304" roughness={1} />
      </mesh>

      {/* Screen surface */}
      <mesh geometry={geometry}>
        <meshBasicMaterial
          ref={matRef}
          map={frame?.texture ?? null}
          color={frame ? '#ffffff' : '#1d2a4a'}
          toneMapped={false}
        />
      </mesh>

      {/* Light thrown from the screen onto seats, floor and walls */}
      <rectAreaLight
        ref={lightRef}
        position={[0, 0, 0.6]}
        width={SCREEN_W}
        height={SCREEN_H}
        color={spill}
        intensity={5.5}
        rotation={[0, Math.PI, 0]}
      />
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Red velvet stage curtains with procedural folds                            */
/* -------------------------------------------------------------------------- */
const Curtains: React.FC = () => {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(2.6, 9.6, 120, 24);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const fold = Math.sin(x * 9.5) * 0.12 + Math.sin(x * 23) * 0.025;
      const sway = (1 - (y + 4.8) / 9.6) * 0.05; // fuller at the bottom
      pos.setZ(i, fold * (1 + sway * 6));
    }
    g.computeVertexNormals();
    return g;
  }, []);

  const material = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#5c0610',
        roughness: 0.9,
        sheen: 1,
        sheenColor: new THREE.Color('#ff4d5e'),
        sheenRoughness: 0.4,
        bumpMap: getFabricBump([6, 12]),
        bumpScale: 0.2,
        side: THREE.DoubleSide,
      }),
    []
  );

  const valance = useMemo(() => {
    const g = new THREE.PlaneGeometry(21, 1.2, 200, 4);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      pos.setZ(i, Math.sin(x * 6) * 0.08);
    }
    g.computeVertexNormals();
    return g;
  }, []);

  return (
    <group>
      <mesh geometry={geometry} material={material} position={[-9.15, 4.35, -10.2]} castShadow receiveShadow />
      <mesh geometry={geometry} material={material} position={[9.15, 4.35, -10.2]} castShadow receiveShadow />
      <mesh geometry={valance} material={material} position={[0, 8.75, -10.15]} />
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Projector beam with floating dust                                          */
/* -------------------------------------------------------------------------- */
const ProjectorBeam: React.FC = () => {
  const { position, quaternion, length } = useMemo(() => {
    const target = SCREEN_CENTER.clone();
    const dir = new THREE.Vector3().subVectors(target, BOOTH);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(BOOTH, target).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    return { position: mid, quaternion: q, length: len };
  }, []);

  const beamMat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    if (beamMat.current) {
      beamMat.current.opacity = 0.028 + Math.sin(clock.getElapsedTime() * 1.7) * 0.004;
    }
  });

  return (
    <group>
      <mesh position={position} quaternion={quaternion}>
        <cylinderGeometry args={[5.2, 0.12, length, 48, 1, true]} />
        <meshBasicMaterial
          ref={beamMat}
          color="#b9c8ff"
          transparent
          opacity={0.03}
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      <mesh position={position} quaternion={quaternion}>
        <cylinderGeometry args={[2.4, 0.06, length, 32, 1, true]} />
        <meshBasicMaterial
          color="#dfe6ff"
          transparent
          opacity={0.03}
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      <Sparkles
        count={140}
        scale={[9, 4, 20]}
        position={[0, 6, 0.5]}
        size={1.6}
        speed={0.15}
        opacity={0.45}
        color="#dbe3ff"
        noise={0.6}
      />
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Architecture: stadium risers, carpet, acoustic walls, ceiling, details     */
/* -------------------------------------------------------------------------- */
const TheaterArchitecture: React.FC<{ highQuality: boolean }> = ({ highQuality }) => {
  const carpet = useMemo(() => getCarpetTexture([10, 1]), []);
  const acoustic = useMemo(() => getAcousticTexture([1, 1]), []);
  const exitTex = useMemo(() => getExitSignTexture(), []);

  const carpetMat = useMemo(
    () => new THREE.MeshStandardMaterial({ map: carpet, roughness: 1, metalness: 0, bumpMap: getFabricBump([20, 2]), bumpScale: 0.4 }),
    [carpet]
  );
  const acousticMat = useMemo(
    () => new THREE.MeshStandardMaterial({ map: acoustic, roughness: 0.95, bumpMap: getFabricBump([3, 6]), bumpScale: 0.3 }),
    [acoustic]
  );
  const nosingMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#8a8f9c', roughness: 0.3, metalness: 0.9 }), []);
  const wallMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#0c0d12', roughness: 0.92 }), []);
  const woodMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#3a2418', roughness: 0.55, metalness: 0.05 }), []);

  const lastRiserTop = 0.45 + (ROWS - 1) * 0.45 + FLOOR_Y;

  return (
    <group>
      {/* Polished stage floor in front of the screen (real reflections) */}
      <mesh position={[0, FLOOR_Y, -7.8]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[ROOM_HALF_W * 2, 5.8]} />
        {highQuality ? (
          <MeshReflectorMaterial
            resolution={512}
            blur={[300, 80]}
            mixBlur={1}
            mixStrength={18}
            mixContrast={1}
            roughness={0.75}
            depthScale={0.8}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.2}
            color="#08090c"
            metalness={0.4}
            mirror={0.5}
          />
        ) : (
          <meshStandardMaterial color="#08090c" roughness={0.3} metalness={0.4} />
        )}
      </mesh>

      {/* Base floor (beneath risers / back) */}
      <mesh position={[0, FLOOR_Y - 0.01, 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[ROOM_HALF_W * 2, 20]} />
        <meshStandardMaterial color="#0a0a0d" roughness={1} />
      </mesh>

      {/* Stadium risers with carpet, brushed-metal nosing and LED step lights */}
      {Array.from({ length: ROWS }).map((_, r) => {
        const posZ = -4.2 + r * 1.5;
        const h = 0.45 + r * 0.45;
        const topY = h + FLOOR_Y;
        const frontZ = posZ - 0.74;
        return (
          <group key={r}>
            <mesh position={[0, h / 2 + FLOOR_Y, posZ]} material={carpetMat} receiveShadow castShadow>
              <boxGeometry args={[ROOM_HALF_W * 2, h, 1.5]} />
            </mesh>
            <mesh position={[0, topY - 0.01, frontZ + 0.02]} material={nosingMat}>
              <boxGeometry args={[ROOM_HALF_W * 2, 0.03, 0.05]} />
            </mesh>
            {/* Aisle step lights: centre aisle and both side aisles */}
            {[-0.62, 0.62, -7.35, 7.35].map((x) => (
              <mesh key={x} position={[x, topY - 0.08, frontZ - 0.005]}>
                <boxGeometry args={[0.28, 0.035, 0.02]} />
                <meshBasicMaterial color={[3.2, 1.6, 0.5]} toneMapped={false} />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* Rear cross-aisle platform */}
      <mesh position={[0, (lastRiserTop + FLOOR_Y) / 2, 9.15]} material={carpetMat} receiveShadow>
        <boxGeometry args={[ROOM_HALF_W * 2, lastRiserTop - FLOOR_Y, 4.2]} />
      </mesh>
      {/* Glass balustrade along the rear aisle */}
      <mesh position={[0, lastRiserTop + 0.5, 7.15]}>
        <boxGeometry args={[ROOM_HALF_W * 2 - 0.4, 1, 0.03]} />
        <meshPhysicalMaterial color="#9fb4d8" transmission={0.9} roughness={0.08} thickness={0.05} transparent opacity={0.25} />
      </mesh>
      <mesh position={[0, lastRiserTop + 1.0, 7.15]} material={nosingMat}>
        <boxGeometry args={[ROOM_HALF_W * 2 - 0.4, 0.05, 0.06]} />
      </mesh>

      {/* Side walls: acoustic fabric panels between walnut fins */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * (ROOM_HALF_W + 0.25), 4.5, 0.5]} material={wallMat} receiveShadow>
            <boxGeometry args={[0.5, 11, 23.5]} />
          </mesh>
          {Array.from({ length: 6 }).map((_, i) => {
            const z = -8.4 + i * 3.4;
            return (
              <group key={i}>
                <mesh position={[side * (ROOM_HALF_W - 0.05), 4.6, z]} material={acousticMat} receiveShadow>
                  <boxGeometry args={[0.12, 7.8, 2.9]} />
                </mesh>
                <mesh position={[side * (ROOM_HALF_W - 0.12), 4.6, z + 1.65]} material={woodMat} castShadow>
                  <boxGeometry args={[0.24, 8.6, 0.22]} />
                </mesh>
                {/* Warm up-light sconce */}
                <mesh position={[side * (ROOM_HALF_W - 0.26), 5.6, z + 1.65]}>
                  <boxGeometry args={[0.06, 0.5, 0.14]} />
                  <meshBasicMaterial color={[4, 2.2, 1]} toneMapped={false} />
                </mesh>
              </group>
            );
          })}
          {/* Surround speakers */}
          {[-2, 4].map((z) => (
            <mesh key={z} position={[side * (ROOM_HALF_W - 0.25), 7.8, z]} castShadow>
              <boxGeometry args={[0.35, 0.7, 0.45]} />
              <meshStandardMaterial color="#060608" roughness={0.7} />
            </mesh>
          ))}
          {/* EXIT sign */}
          <mesh position={[side * (ROOM_HALF_W - 0.1), 3.3, -6.3]} rotation={[0, -side * Math.PI / 2, 0]}>
            <planeGeometry args={[0.9, 0.34]} />
            <meshBasicMaterial map={exitTex} color={[2.2, 2.2, 2.2]} toneMapped={false} />
          </mesh>
          {/* Warm wall wash */}
          <pointLight position={[side * 8.6, 6, -3]} intensity={2.2} distance={9} decay={2} color="#ff9a5a" />
          <pointLight position={[side * 8.6, 6, 5]} intensity={2.2} distance={9} decay={2} color="#ff9a5a" />
        </group>
      ))}

      {/* Back wall with projection-booth ports */}
      <mesh position={[0, 4.5, 11.5]} material={wallMat}>
        <boxGeometry args={[ROOM_HALF_W * 2 + 0.5, 11, 0.5]} />
      </mesh>
      <mesh position={[BOOTH.x, BOOTH.y, 11.22]}>
        <planeGeometry args={[1.6, 0.7]} />
        <meshBasicMaterial color={[2.6, 2.9, 3.6]} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      {[-3, 3].map((x) => (
        <mesh key={x} position={[x, 7.2, 11.22]}>
          <planeGeometry args={[1.2, 0.5]} />
          <meshBasicMaterial color="#1a2236" side={THREE.DoubleSide} />
        </mesh>
      ))}

      {/* Ceiling with acoustic clouds and star-field downlights */}
      <mesh position={[0, 9.9, 0.5]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[ROOM_HALF_W * 2 + 0.5, 23.5]} />
        <meshStandardMaterial color="#050507" roughness={1} />
      </mesh>
      {[-6, 0, 6].map((z) => (
        <mesh key={z} position={[0, 9.35, z]} castShadow>
          <boxGeometry args={[16, 0.18, 3.6]} />
          <meshStandardMaterial color="#121319" roughness={0.9} />
        </mesh>
      ))}
      <CeilingStars />
    </group>
  );
};

const CeilingStars: React.FC = () => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const count = 90;
  useEffect(() => {
    const m = new THREE.Matrix4();
    const rand = (() => {
      let s = 1337;
      return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    })();
    for (let i = 0; i < count; i++) {
      m.makeTranslation((rand() - 0.5) * 19, 9.24, (rand() - 0.5) * 21 + 0.5);
      ref.current?.setMatrixAt(i, m);
    }
    if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
  }, []);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} rotation={[0, 0, 0]}>
      <sphereGeometry args={[0.03, 6, 6]} />
      <meshBasicMaterial color={[2.4, 2.2, 1.9]} toneMapped={false} />
    </instancedMesh>
  );
};

/* -------------------------------------------------------------------------- */
/*  Scene                                                                      */
/* -------------------------------------------------------------------------- */
export const CinemaTheater3D: React.FC<CinemaTheater3DProps> = ({
  seats,
  selectedSeatIds,
  previewSeat,
  resetTrigger,
  movieTitle,
  format,
  backdropUrl,
  onSeatClick,
}) => {
  const [highQuality, setHighQuality] = useState(true);

  return (
    <Canvas
      shadows="soft"
      dpr={[1, 2]}
      gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      className="h-full w-full bg-[#030305]"
      onPointerMissed={() => (document.body.style.cursor = 'auto')}
    >
      <PerformanceMonitor onDecline={() => setHighQuality(false)} onIncline={() => setHighQuality(true)} flipflops={3}>
        <AdaptiveDpr pixelated={false} />
      </PerformanceMonitor>

      <PerspectiveCamera makeDefault position={[17, 13, 21]} fov={50} near={0.1} far={100} />
      <color attach="background" args={['#030305']} />
      <fog attach="fog" args={['#030305', 22, 48]} />

      {/* Dimmed house lighting */}
      <ambientLight intensity={0.06} color="#9aa7c7" />
      <hemisphereLight args={['#3b4466', '#120607', 0.18]} />
      <spotLight
        position={[0, 9.2, 4]}
        angle={0.9}
        penumbra={1}
        intensity={22}
        distance={22}
        decay={1.6}
        color="#ffe2c4"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />

      {/* Offline studio environment for realistic reflections & sheen (no network) */}
      <Environment resolution={256} environmentIntensity={0.35}>
        <Lightformer form="rect" intensity={3} color="#9fb2ff" position={[0, 4, -12]} scale={[18, 8, 1]} />
        <Lightformer form="rect" intensity={0.8} color="#ff9a5a" position={[-10, 5, 0]} rotation-y={Math.PI / 2} scale={[20, 3, 1]} />
        <Lightformer form="rect" intensity={0.8} color="#ff9a5a" position={[10, 5, 0]} rotation-y={-Math.PI / 2} scale={[20, 3, 1]} />
        <Lightformer form="ring" intensity={1.2} color="#ffffff" position={[0, 9, 4]} rotation-x={Math.PI / 2} scale={3} />
      </Environment>

      <Suspense fallback={null}>
        <ProjectionScreen movieTitle={movieTitle} format={format} backdropUrl={backdropUrl} />
        <Curtains />
        <TheaterArchitecture highQuality={highQuality} />
        <ProjectorBeam />

        <group>
          {seats.map((seat) => (
            <CinemaSeat3D
              key={seat.id}
              seat={seat}
              isSelected={selectedSeatIds.includes(seat.id)}
              isPreviewing={previewSeat?.id === seat.id}
              onSeatClick={onSeatClick}
            />
          ))}
        </group>
      </Suspense>

      <CameraController previewSeat={previewSeat} resetTrigger={resetTrigger} />

      {highQuality && (
        <EffectComposer multisampling={4} enableNormalPass={false}>
          <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.2} intensity={0.85} radius={0.7} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
          <Vignette eskil={false} offset={0.25} darkness={0.75} />
          <Noise premultiply opacity={0.06} />
        </EffectComposer>
      )}
    </Canvas>
  );
};
