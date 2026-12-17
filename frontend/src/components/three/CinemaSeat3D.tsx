import React, { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { RoundedBoxGeometry } from 'three-stdlib';
import * as THREE from 'three';
import { Seat } from '../../types';
import { getFabricBump } from './theaterTextures';

interface CinemaSeat3DProps {
  seat: Seat;
  isSelected: boolean;
  isPreviewing: boolean;
  onSeatClick: (seat: Seat) => void;
}

/* -------------------------------------------------------------------------- */
/*  Shared geometry (built once, reused by every seat)                         */
/* -------------------------------------------------------------------------- */
let GEO: ReturnType<typeof buildGeometry> | null = null;
function buildGeometry() {
  return {
    cushion: new RoundedBoxGeometry(0.62, 0.17, 0.6, 4, 0.07),
    back: new RoundedBoxGeometry(0.6, 0.78, 0.17, 4, 0.075),
    head: new RoundedBoxGeometry(0.5, 0.2, 0.15, 4, 0.07),
    shell: new RoundedBoxGeometry(0.66, 0.86, 0.06, 3, 0.03),
    arm: new RoundedBoxGeometry(0.1, 0.07, 0.64, 3, 0.03),
    armSide: new RoundedBoxGeometry(0.07, 0.42, 0.52, 2, 0.025),
    cup: new THREE.TorusGeometry(0.04, 0.012, 8, 20),
    cupInner: new THREE.CylinderGeometry(0.036, 0.03, 0.06, 16),
    glow: new THREE.CircleGeometry(0.5, 32),
    ring: new THREE.RingGeometry(0.44, 0.52, 48),
  };
}
const geo = () => (GEO ??= buildGeometry());

/* -------------------------------------------------------------------------- */
/*  Shared materials, cached per upholstery color                              */
/* -------------------------------------------------------------------------- */
const velvetCache = new Map<string, THREE.MeshPhysicalMaterial>();
function velvet(color: string, opts: { emissive?: string; emissiveIntensity?: number } = {}) {
  const key = `${color}-${opts.emissive ?? ''}-${opts.emissiveIntensity ?? 0}`;
  let m = velvetCache.get(key);
  if (!m) {
    const base = new THREE.Color(color);
    const sheen = base.clone().lerp(new THREE.Color('#ffffff'), 0.45);
    m = new THREE.MeshPhysicalMaterial({
      color: base,
      roughness: 0.82,
      metalness: 0,
      sheen: 1,
      sheenColor: sheen,
      sheenRoughness: 0.35,
      bumpMap: getFabricBump([4, 4]),
      bumpScale: 0.35,
      emissive: new THREE.Color(opts.emissive ?? '#000000'),
      emissiveIntensity: opts.emissiveIntensity ?? 0,
    });
    velvetCache.set(key, m);
  }
  return m;
}

let SHARED: {
  shell: THREE.MeshStandardMaterial;
  arm: THREE.MeshPhysicalMaterial;
  armSide: THREE.MeshStandardMaterial;
  chrome: THREE.MeshStandardMaterial;
  cupInner: THREE.MeshStandardMaterial;
} | null = null;
function shared() {
  return (SHARED ??= {
    shell: new THREE.MeshStandardMaterial({ color: '#0c0d12', roughness: 0.45, metalness: 0.2 }),
    arm: new THREE.MeshPhysicalMaterial({
      color: '#15161c',
      roughness: 0.35,
      clearcoat: 0.8,
      clearcoatRoughness: 0.25,
    }),
    armSide: new THREE.MeshStandardMaterial({ color: '#101117', roughness: 0.6, metalness: 0.15 }),
    chrome: new THREE.MeshStandardMaterial({ color: '#c9ccd6', roughness: 0.18, metalness: 1 }),
    cupInner: new THREE.MeshStandardMaterial({ color: '#050507', roughness: 0.9 }),
  });
}

const CATEGORY_COLORS: Record<string, string> = {
  Standard: '#4a5368',
  Premium: '#1f6fa3',
  VIP: '#a77a2c',
  Couple: '#9b2a66',
};

export const CinemaSeat3D: React.FC<CinemaSeat3DProps> = ({ seat, isSelected, isPreviewing, onSeatClick }) => {
  const [hovered, setHovered] = useState(false);
  const groupRef = useRef<THREE.Group>(null);
  const glowRef = useRef<THREE.MeshBasicMaterial>(null);
  const bounce = useRef(0);

  const isOccupied = seat.status === 'occupied';
  const isHeld = seat.status === 'temporarily_reserved';
  const isUnavailable = isOccupied || isHeld;
  const isVIP = seat.category_name === 'VIP';
  const isCouple = seat.category_name === 'Couple';
  const widthScale = isCouple ? 1.2 : isVIP ? 1.08 : 0.98;

  const upholstery = useMemo(() => {
    if (isSelected) return velvet('#c8101c', { emissive: '#ff1a28', emissiveIntensity: 0.55 });
    if (isOccupied) return velvet('#1b1c22');
    if (isHeld) return velvet('#8a5a12', { emissive: '#f59e0b', emissiveIntensity: 0.15 });
    return velvet(CATEGORY_COLORS[seat.category_name] ?? CATEGORY_COLORS.Standard);
  }, [isSelected, isOccupied, isHeld, seat.category_name]);

  const glowColor = isSelected ? '#ff2a36' : isUnavailable ? '#555a66' : '#ffffff';
  const g = geo();
  const s = shared();

  // Spring-like hover lift, selection float, and click "squash" bounce
  useFrame((state, delta) => {
    const grp = groupRef.current;
    if (!grp) return;
    const t = state.clock.getElapsedTime();
    bounce.current = Math.max(0, bounce.current - delta * 2.4);

    const hoverLift = hovered && !isUnavailable ? 0.08 : 0;
    const selFloat = isSelected ? 0.04 + Math.sin(t * 2.2 + seat.id) * 0.015 : 0;
    const b = bounce.current;
    const squash = Math.sin(b * Math.PI * 3) * b * 0.12;

    const targetY = seat.pos_y + hoverLift + selFloat;
    grp.position.y = THREE.MathUtils.damp(grp.position.y, targetY, 10, delta);

    const k = hovered && !isUnavailable ? 1.05 : 1;
    const sx = widthScale * k * (1 + squash);
    const sy = k * (1 - squash);
    grp.scale.x = THREE.MathUtils.damp(grp.scale.x, sx, 14, delta);
    grp.scale.y = THREE.MathUtils.damp(grp.scale.y, sy, 14, delta);
    grp.scale.z = THREE.MathUtils.damp(grp.scale.z, k, 14, delta);

    if (glowRef.current) {
      const target = isSelected ? 0.85 + Math.sin(t * 3) * 0.15 : hovered ? 0.45 : isPreviewing ? 0.6 : 0;
      glowRef.current.opacity = THREE.MathUtils.damp(glowRef.current.opacity, target, 8, delta);
    }
  });

  return (
    <group
      ref={groupRef}
      position={[seat.pos_x, seat.pos_y, seat.pos_z]}
      scale={[widthScale, 1, 1]}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = isUnavailable ? 'not-allowed' : 'pointer';
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
      onClick={(e) => {
        e.stopPropagation();
        bounce.current = 1;
        onSeatClick(seat);
      }}
    >
      {/* Floor glow pool (blooms when selected / hovered) */}
      <mesh geometry={g.glow} position={[0, -0.39, 0.08]} rotation={[-Math.PI / 2, 0, 0]}>
        <meshBasicMaterial
          ref={glowRef}
          color={glowColor}
          transparent
          opacity={0}
          depthWrite={false}
          toneMapped={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Seat cushion */}
      <mesh geometry={g.cushion} material={upholstery} position={[0, 0, 0.02]} castShadow receiveShadow />

      {/* Backrest + rear shell */}
      <group position={[0, 0.42, 0.3]} rotation={[0.16, 0, 0]}>
        <mesh geometry={g.back} material={upholstery} castShadow receiveShadow />
        <mesh geometry={g.shell} material={s.shell} position={[0, 0.02, 0.11]} castShadow />
        {/* Headrest bolster */}
        <mesh
          geometry={g.head}
          material={isVIP && !isSelected && !isUnavailable ? velvet('#c9a050') : upholstery}
          position={[0, 0.43, -0.01]}
          castShadow
        />
      </group>

      {/* Armrests with side panels, chrome trims and cupholders */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.37, 0, 0]}>
          <mesh geometry={g.armSide} material={s.armSide} position={[0, -0.06, 0.08]} castShadow receiveShadow />
          <mesh geometry={g.arm} material={s.arm} position={[0, 0.18, 0.04]} castShadow />
          <mesh geometry={g.cup} material={s.chrome} position={[0, 0.215, -0.22]} rotation={[Math.PI / 2, 0, 0]} />
          <mesh geometry={g.cupInner} material={s.cupInner} position={[0, 0.19, -0.22]} />
        </group>
      ))}

      {/* Active preview ring */}
      {isPreviewing && (
        <mesh geometry={g.ring} position={[0, -0.38, 0.05]} rotation={[-Math.PI / 2, 0, 0]}>
          <meshBasicMaterial color="#ffffff" transparent opacity={0.9} toneMapped={false} />
        </mesh>
      )}

      {/* Hover tooltip */}
      {hovered && (
        <Html position={[0, 1.35, 0]} center distanceFactor={12} style={{ pointerEvents: 'none' }}>
          <div className="whitespace-nowrap rounded-2xl border border-white/20 bg-white/10 px-3.5 py-2 text-center shadow-2xl backdrop-blur-xl">
            <p className="text-xs font-bold text-white">
              Seat {seat.seat_code} · <span className="text-[#D6A84F]">{seat.category_name}</span>
            </p>
            <p className="text-[11px] text-zinc-200">
              {isOccupied ? 'Occupied' : isHeld ? 'Temporarily Reserved' : `₱${seat.price} · Click to select`}
            </p>
          </div>
        </Html>
      )}
    </group>
  );
};
