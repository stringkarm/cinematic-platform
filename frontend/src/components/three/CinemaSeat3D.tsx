import React, { useState } from 'react';
import { Html } from '@react-three/drei';
import { Seat } from '../../types';

interface CinemaSeat3DProps {
  seat: Seat;
  isSelected: boolean;
  isPreviewing: boolean;
  onSeatClick: (seat: Seat) => void;
}

export const CinemaSeat3D: React.FC<CinemaSeat3DProps> = ({
  seat,
  isSelected,
  isPreviewing,
  onSeatClick,
}) => {
  const [hovered, setHovered] = useState(false);

  const isOccupied = seat.status === 'occupied';
  const isHeld = seat.status === 'temporarily_reserved';
  const isUnavailable = isOccupied || isHeld;

  let seatColor = '#64748B'; // Available Standard
  if (isOccupied) {
    seatColor = '#333640';
  } else if (isHeld) {
    seatColor = '#F59E0B';
  } else if (isSelected) {
    seatColor = '#E50914';
  } else if (seat.category_name === 'VIP') {
    seatColor = '#D6A84F';
  } else if (seat.category_name === 'Premium') {
    seatColor = '#38BDF8';
  } else if (seat.category_name === 'Couple') {
    seatColor = '#EC4899';
  }

  const isVIP = seat.category_name === 'VIP';
  const isCouple = seat.category_name === 'Couple';
  const widthScale = isCouple ? 1.18 : isVIP ? 1.08 : 0.96;

  return (
    <group
      position={[seat.pos_x, seat.pos_y, seat.pos_z]}
      scale={hovered && !isUnavailable ? [1.06 * widthScale, 1.06, 1.06] : [widthScale, 1, 1]}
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
        onSeatClick(seat);
      }}
    >
      {/* Pedestal base */}
      <mesh position={[0, -0.22, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.16, 0.36, 12]} />
        <meshStandardMaterial color="#181A20" metalness={0.6} roughness={0.4} />
      </mesh>

      {/* Seat cushion */}
      <mesh position={[0, 0, 0.04]} castShadow receiveShadow>
        <boxGeometry args={[0.66, 0.14, 0.62]} />
        <meshStandardMaterial
          color={seatColor}
          roughness={isVIP ? 0.35 : 0.65}
          metalness={isSelected ? 0.25 : 0.1}
          emissive={isSelected ? '#E50914' : isPreviewing ? '#FFFFFF' : '#000000'}
          emissiveIntensity={isSelected ? 0.35 : isPreviewing ? 0.2 : 0}
        />
      </mesh>

      {/* Contoured Backrest (angled slightly backward toward +Z) */}
      <mesh position={[0, 0.38, 0.32]} rotation={[0.14, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.64, 0.72, 0.14]} />
        <meshStandardMaterial
          color={seatColor}
          roughness={isVIP ? 0.35 : 0.65}
          emissive={isSelected ? '#E50914' : '#000000'}
          emissiveIntensity={isSelected ? 0.3 : 0}
        />
      </mesh>

      {/* Headrest */}
      <mesh position={[0, 0.8, 0.36]} rotation={[0.08, 0, 0]} castShadow>
        <boxGeometry args={[0.46, 0.2, 0.13]} />
        <meshStandardMaterial
          color={isVIP ? '#E6BE6A' : seatColor}
          roughness={0.45}
          emissive={isSelected ? '#E50914' : '#000000'}
          emissiveIntensity={isSelected ? 0.25 : 0}
        />
      </mesh>

      {/* Left Armrest */}
      <mesh position={[-0.36, 0.16, 0.05]} castShadow>
        <boxGeometry args={[0.08, 0.12, 0.56]} />
        <meshStandardMaterial color="#1E2028" roughness={0.4} metalness={0.3} />
      </mesh>

      {/* Right Armrest */}
      <mesh position={[0.36, 0.16, 0.05]} castShadow>
        <boxGeometry args={[0.08, 0.12, 0.56]} />
        <meshStandardMaterial color="#1E2028" roughness={0.4} metalness={0.3} />
      </mesh>

      {/* Active Preview Ring */}
      {isPreviewing && (
        <mesh position={[0, -0.38, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.42, 0.52, 24]} />
          <meshBasicMaterial color="#FFFFFF" transparent opacity={0.9} />
        </mesh>
      )}

      {/* Hover Tooltip */}
      {hovered && (
        <Html position={[0, 1.25, 0]} center distanceFactor={12} style={{ pointerEvents: 'none' }}>
          <div className="whitespace-nowrap rounded-lg border border-white/20 bg-[#08090D]/95 px-3 py-1.5 text-center shadow-2xl backdrop-blur-md">
            <p className="text-xs font-bold text-white">
              Seat {seat.seat_code} · <span className="text-[#D6A84F]">{seat.category_name}</span>
            </p>
            <p className="text-[11px] text-zinc-300">
              {isOccupied ? 'Occupied' : isHeld ? 'Temporarily Reserved' : `₱${seat.price} · Click to inspect`}
            </p>
          </div>
        </Html>
      )}
    </group>
  );
};
