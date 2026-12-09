'use client';

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import type { CameraMode, SectionId } from '../../types';
import { PLINTH_POSITIONS } from './GalleryExhibits';

interface Waypoint {
  position: [number, number, number];
  target: [number, number, number];
}

function getExhibitWaypoint(index: number): Waypoint {
  const [px, , pz] = PLINTH_POSITIONS[index] ?? PLINTH_POSITIONS[0];
  const inwardX = px < 0 ? 1.85 : -1.85;
  const frontZ = pz > 0 ? 1.85 : 2.15;
  return {
    position: [px + inwardX, 1.88, pz + frontZ],
    target: [px + (px < 0 ? 0.35 : -0.35), 1.48, pz],
  };
}

export function getGalleryWaypoint(section: SectionId, selectedProjectIndex: number): Waypoint {
  switch (section) {
    case 'overview':
      return { position: [0.0, 2.08, 6.25], target: [0.0, 1.55, -2.4] };
    case 'projects':
      return getExhibitWaypoint(selectedProjectIndex);
    case 'architecture':
      return { position: [0.85, 2.35, 0.25], target: [0.0, 2.25, -6.3] };
    case 'experience':
      return { position: [-3.6, 1.72, 3.3], target: [0.6, 1.35, -1.6] };
    case 'contact':
      return { position: [2.8, 1.95, 4.9], target: [-0.2, 1.55, -2.8] };
  }
}

interface GalleryRigProps {
  activeSection: SectionId;
  selectedProjectIndex: number;
  cameraMode: CameraMode;
  teleportTarget: [number, number] | null;
  reducedMotion: boolean;
  onTeleportComplete: () => void;
  onCameraMove?: (pos: [number, number, number]) => void;
}

export function GalleryRig({
  activeSection,
  selectedProjectIndex,
  cameraMode,
  teleportTarget,
  reducedMotion,
  onTeleportComplete,
  onCameraMove,
}: GalleryRigProps) {
  const { camera } = useThree();
  const orbitRef = useRef<OrbitControlsImpl | null>(null);
  const currentTarget = useRef(new THREE.Vector3(0, 1.55, -2.4));
  const desiredPos = useRef(new THREE.Vector3(0, 2.08, 6.25));
  const desiredTarget = useRef(new THREE.Vector3(0, 1.55, -2.4));
  const lastReport = useRef(0);

  const pressedKeys = useRef<Set<string>>(new Set());
  const walkForward = useRef(new THREE.Vector3());
  const walkRight = useRef(new THREE.Vector3());
  const moveDelta = useRef(new THREE.Vector3());

  useEffect(() => {
    const wp = getGalleryWaypoint(activeSection, selectedProjectIndex);
    camera.position.set(...wp.position);
    currentTarget.current.set(...wp.target);
    camera.lookAt(currentTarget.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 'a' || k === 's' || k === 'd') {
        pressedKeys.current.add(k);
      }
    };
    const onUp = (e: KeyboardEvent) => {
      pressedKeys.current.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);

  useEffect(() => {
    if (cameraMode === 'orbit' && orbitRef.current) {
      orbitRef.current.target.copy(currentTarget.current);
      orbitRef.current.update();
    }
  }, [cameraMode]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.08);

    if (onCameraMove && state.clock.elapsedTime - lastReport.current > 0.25) {
      lastReport.current = state.clock.elapsedTime;
      onCameraMove([
        Number(camera.position.x.toFixed(2)),
        Number(camera.position.y.toFixed(2)),
        Number(camera.position.z.toFixed(2)),
      ]);
    }

    if (cameraMode === 'orbit') {
      const controls = orbitRef.current;
      if (!controls) return;

      if (teleportTarget) {
        const [tx, tz] = teleportTarget;
        const dx = tx - camera.position.x;
        const dz = tz - camera.position.z;
        const stepX = THREE.MathUtils.damp(0, dx, 4.5, dt);
        const stepZ = THREE.MathUtils.damp(0, dz, 4.5, dt);
        camera.position.x += stepX;
        camera.position.z += stepZ;
        controls.target.x += stepX;
        controls.target.z += stepZ;
        controls.update();

        if (Math.hypot(dx, dz) < 0.08) {
          onTeleportComplete();
        }
      }

      const keys = pressedKeys.current;
      const forwardInput = (keys.has('w') ? 1 : 0) - (keys.has('s') ? 1 : 0);
      const strafeInput = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0);
      if (forwardInput !== 0 || strafeInput !== 0) {
        camera.getWorldDirection(walkForward.current);
        walkForward.current.y = 0;
        if (walkForward.current.lengthSq() > 0.0001) walkForward.current.normalize();
        walkRight.current.crossVectors(walkForward.current, camera.up).normalize();

        moveDelta.current
          .set(0, 0, 0)
          .addScaledVector(walkForward.current, forwardInput)
          .addScaledVector(walkRight.current, strafeInput)
          .normalize()
          .multiplyScalar(3.4 * dt);

        const nextX = THREE.MathUtils.clamp(camera.position.x + moveDelta.current.x, -5.2, 5.2);
        const nextZ = THREE.MathUtils.clamp(camera.position.z + moveDelta.current.z, -4.8, 6.4);
        const actualDx = nextX - camera.position.x;
        const actualDz = nextZ - camera.position.z;

        camera.position.x = nextX;
        camera.position.z = nextZ;
        controls.target.x += actualDx;
        controls.target.z += actualDz;
        controls.update();
      }
      currentTarget.current.copy(controls.target);
      return;
    }

    const wp = getGalleryWaypoint(activeSection, selectedProjectIndex);
    const parallax = reducedMotion ? 0 : activeSection === 'overview' ? 0.22 : 0.09;

    desiredPos.current.set(
      wp.position[0] + state.pointer.x * parallax,
      wp.position[1] + state.pointer.y * (parallax * 0.45),
      wp.position[2]
    );
    desiredTarget.current.set(
      wp.target[0] + state.pointer.x * (parallax * 0.25),
      wp.target[1] + state.pointer.y * (parallax * 0.2),
      wp.target[2]
    );

    const lambda = reducedMotion ? 16 : 3.8;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredPos.current.x, lambda, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredPos.current.y, lambda, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredPos.current.z, lambda, dt);

    currentTarget.current.x = THREE.MathUtils.damp(currentTarget.current.x, desiredTarget.current.x, lambda, dt);
    currentTarget.current.y = THREE.MathUtils.damp(currentTarget.current.y, desiredTarget.current.y, lambda, dt);
    currentTarget.current.z = THREE.MathUtils.damp(currentTarget.current.z, desiredTarget.current.z, lambda, dt);

    camera.lookAt(currentTarget.current);
  });

  if (cameraMode === 'orbit') {
    return (
      <OrbitControls
        ref={orbitRef}
        makeDefault
        enableDamping
        dampingFactor={0.07}
        minDistance={0.9}
        maxDistance={9.5}
        minPolarAngle={0.25}
        maxPolarAngle={Math.PI / 2 - 0.04}
      />
    );
  }

  return null;
}
