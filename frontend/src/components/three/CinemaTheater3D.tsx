import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { PerspectiveCamera, Text } from '@react-three/drei';
import * as THREE from 'three';
import { Seat } from '../../types';
import { CinemaSeat3D } from './CinemaSeat3D';
import { CameraController } from './CameraController';

interface CinemaTheater3DProps {
  seats: Seat[];
  selectedSeatIds: number[];
  previewSeat: Seat | null;
  resetTrigger: number;
  movieTitle?: string;
  format?: string;
  onSeatClick: (seat: Seat) => void;
}

const AnimatedScreen: React.FC<{ movieTitle?: string; format?: string }> = ({ movieTitle, format }) => {
  const matRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(({ clock }) => {
    if (matRef.current) {
      const pulse = 0.45 + Math.sin(clock.getElapsedTime() * 1.4) * 0.08;
      matRef.current.emissiveIntensity = pulse;
    }
  });

  return (
    <group position={[0, 4.2, -10.5]}>
      {/* Black Velvet Screen Frame */}
      <mesh position={[0, 0, -0.15]}>
        <boxGeometry args={[18.8, 8.6, 0.25]} />
        <meshStandardMaterial color="#050508" roughness={0.9} />
      </mesh>

      {/* Main Projection Screen */}
      <mesh position={[0, 0, 0.02]}>
        <planeGeometry args={[18, 7.8]} />
        <meshStandardMaterial
          ref={matRef}
          color="#1D263B"
          emissive="#4C6EF5"
          emissiveIntensity={0.45}
          roughness={0.3}
          metalness={0.05}
        />
      </mesh>

      {/* Movie Title Overlay on Screen */}
      <Text
        position={[0, 0.35, 0.08]}
        fontSize={0.95}
        color="#FFFFFF"
        anchorX="center"
        anchorY="middle"
        maxWidth={15}
      >
        {movieTitle ? movieTitle.toUpperCase() : 'CINEMATIC IMAX'}
      </Text>
      <Text
        position={[0, -0.65, 0.08]}
        fontSize={0.36}
        color="#D6A84F"
        anchorX="center"
        anchorY="middle"
      >
        {`${format || 'IMAX LASER'} · DOLBY ATMOS · PREVIEWING SIGHTLINE`}
      </Text>

      {/* Screen ambient bounce light */}
      <pointLight position={[0, 0, 2.5]} intensity={14} distance={24} color="#8BA6FF" />
    </group>
  );
};

const TheaterArchitecture: React.FC = () => {
  const rowIndices = [0, 1, 2, 3, 4, 5, 6, 7];

  return (
    <group>
      {/* Main Glossy Dark Floor (with subtle reflections) */}
      <mesh position={[0, -0.35, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[24, 28]} />
        <meshStandardMaterial color="#0D0F15" roughness={0.22} metalness={0.35} />
      </mesh>

      {/* Tiered Stadium Risers for Rows A..H */}
      {rowIndices.map((r) => {
        const posZ = -4.2 + r * 1.5;
        const riserHeight = 0.45 + r * 0.45;
        return (
          <group key={r}>
            <mesh position={[0, riserHeight / 2 - 0.35, posZ]} receiveShadow>
              <boxGeometry args={[17.5, riserHeight, 1.48]} />
              <meshStandardMaterial color="#141720" roughness={0.75} metalness={0.1} />
            </mesh>
            {/* Subtle Red LED Step Light along center aisle */}
            <mesh position={[-0.48, riserHeight - 0.33, posZ - 0.72]}>
              <boxGeometry args={[0.08, 0.04, 0.35]} />
              <meshBasicMaterial color="#E50914" />
            </mesh>
            <mesh position={[0.48, riserHeight - 0.33, posZ - 0.72]}>
              <boxGeometry args={[0.08, 0.04, 0.35]} />
              <meshBasicMaterial color="#E50914" />
            </mesh>
          </group>
        );
      })}

      {/* Acoustic Side Walls */}
      <mesh position={[-10.5, 4.5, -1]} receiveShadow>
        <boxGeometry args={[0.5, 11, 26]} />
        <meshStandardMaterial color="#101218" roughness={0.85} />
      </mesh>
      <mesh position={[10.5, 4.5, -1]} receiveShadow>
        <boxGeometry args={[0.5, 11, 26]} />
        <meshStandardMaterial color="#101218" roughness={0.85} />
      </mesh>

      {/* Acoustic Wall Ribs & Warm Sconces */}
      {[-7, -3, 1, 5, 9].map((zPos, i) => (
        <group key={i}>
          <mesh position={[-10.2, 4.5, zPos]}>
            <boxGeometry args={[0.18, 9, 0.4]} />
            <meshStandardMaterial color="#1C1F2A" roughness={0.7} />
          </mesh>
          <mesh position={[10.2, 4.5, zPos]}>
            <boxGeometry args={[0.18, 9, 0.4]} />
            <meshStandardMaterial color="#1C1F2A" roughness={0.7} />
          </mesh>
          {/* Sconce glow */}
          <mesh position={[-10.05, 5.2, zPos]}>
            <boxGeometry args={[0.08, 0.55, 0.16]} />
            <meshBasicMaterial color="#FF9E64" />
          </mesh>
          <mesh position={[10.05, 5.2, zPos]}>
            <boxGeometry args={[0.08, 0.55, 0.16]} />
            <meshBasicMaterial color="#FF9E64" />
          </mesh>
        </group>
      ))}

      {/* Back Wall & Projection Booth Window */}
      <mesh position={[0, 4.5, 11.5]}>
        <boxGeometry args={[21, 11, 0.5]} />
        <meshStandardMaterial color="#0D0F14" roughness={0.9} />
      </mesh>
      <mesh position={[0, 7.2, 11.2]}>
        <boxGeometry args={[2.8, 0.9, 0.15]} />
        <meshBasicMaterial color="#93C5FD" />
      </mesh>

      {/* Ceiling */}
      <mesh position={[0, 9.8, -1]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[22, 26]} />
        <meshStandardMaterial color="#090A0F" roughness={0.95} />
      </mesh>
    </group>
  );
};

export const CinemaTheater3D: React.FC<CinemaTheater3DProps> = ({
  seats,
  selectedSeatIds,
  previewSeat,
  resetTrigger,
  movieTitle,
  format,
  onSeatClick,
}) => {
  return (
    <Canvas shadows dpr={[1, 2]} className="h-full w-full bg-[#06070B]">
      <PerspectiveCamera makeDefault position={[10.5, 8.2, 12.2]} fov={52} near={0.1} far={100} />
      <fog attach="fog" args={['#06070B', 18, 42]} />

      {/* Cinematic Lighting */}
      <ambientLight intensity={0.45} color="#CBD5E1" />
      <directionalLight position={[6, 12, 8]} intensity={0.9} castShadow color="#F8FAFC" />
      <pointLight position={[-8, 6, 2]} intensity={3.5} distance={18} color="#FF6B4A" />
      <pointLight position={[8, 6, 2]} intensity={3.5} distance={18} color="#FF6B4A" />

      <AnimatedScreen movieTitle={movieTitle} format={format} />
      <TheaterArchitecture />

      {/* All Theater Seats */}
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

      <CameraController previewSeat={previewSeat} resetTrigger={resetTrigger} />
    </Canvas>
  );
};
