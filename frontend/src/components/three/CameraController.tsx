import React, { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { Seat } from '../../types';

export const SCREEN_CENTER = new THREE.Vector3(0, 4.2, -10.5);
const DEFAULT_CAMERA_POS = new THREE.Vector3(10.5, 8.2, 12.2);
const DEFAULT_TARGET = new THREE.Vector3(0, 2.2, -2.5);

interface CameraControllerProps {
  previewSeat: Seat | null;
  resetTrigger: number;
}

export const CameraController: React.FC<CameraControllerProps> = ({ previewSeat, resetTrigger }) => {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();

  const desiredPos = useRef(DEFAULT_CAMERA_POS.clone());
  const desiredTarget = useRef(DEFAULT_TARGET.clone());
  const isTransitioning = useRef(false);

  useEffect(() => {
    if (previewSeat) {
      // Exact eye-level position of the chosen seat
      desiredPos.current.set(previewSeat.pos_x, previewSeat.pos_y + 1.05, previewSeat.pos_z + 0.15);
      desiredTarget.current.copy(SCREEN_CENTER);
      isTransitioning.current = true;
    } else {
      desiredPos.current.copy(DEFAULT_CAMERA_POS);
      desiredTarget.current.copy(DEFAULT_TARGET);
      isTransitioning.current = true;
    }
  }, [previewSeat, resetTrigger]);

  useFrame((_, delta) => {
    if (!isTransitioning.current) return;
    const speed = 1 - Math.exp(-delta * 2.8); // frame-rate independent cinematic easing

    camera.position.lerp(desiredPos.current, speed);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(desiredTarget.current, speed);
      controlsRef.current.update();
    } else {
      camera.lookAt(desiredTarget.current);
    }

    if (camera.position.distanceTo(desiredPos.current) < 0.03) {
      camera.position.copy(desiredPos.current);
      if (controlsRef.current) {
        controlsRef.current.target.copy(desiredTarget.current);
        controlsRef.current.update();
      }
      isTransitioning.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.06}
      rotateSpeed={0.6}
      zoomSpeed={0.7}
      minDistance={previewSeat ? 0.5 : 4}
      maxDistance={24}
      maxPolarAngle={Math.PI / 2 - 0.04}
      minPolarAngle={0.15}
      enablePan={!previewSeat}
      onStart={() => {
        // Allow user to take over camera immediately on drag
        isTransitioning.current = false;
      }}
    />
  );
};
