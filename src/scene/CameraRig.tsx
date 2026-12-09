'use client';

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { CameraMode, SectionId } from '../types';

interface Waypoint {
  position: [number, number, number];
  target: [number, number, number];
}

export const CAMERA_WAYPOINTS: Record<SectionId, Waypoint> = {
  overview: {
    position: [0.34, 0.65, 1.88],
    target: [-0.14, 0.23, -0.04],
  },
  projects: {
    position: [-0.26, 0.37, 0.74],
    target: [-0.05, 0.35, -0.20],
  },
  architecture: {
    position: [0.14, 0.44, 0.94],
    target: [0.60, 0.36, -0.20],
  },
  experience: {
    position: [0.18, 0.56, 0.76],
    target: [0.46, 0.06, 0.08],
  },
  contact: {
    position: [-0.34, 0.31, 0.94],
    target: [-0.15, 0.09, 0.24],
  },
};

interface CameraRigProps {
  activeSection: SectionId;
  cameraMode: CameraMode;
  reducedMotion: boolean;
  onCameraMove?: (pos: [number, number, number]) => void;
}

export function CameraRig({
  activeSection,
  cameraMode,
  reducedMotion,
  onCameraMove,
}: CameraRigProps) {
  const { camera } = useThree();
  const currentTarget = useRef(new THREE.Vector3(...CAMERA_WAYPOINTS.overview.target));
  const desiredPos = useRef(new THREE.Vector3(...CAMERA_WAYPOINTS.overview.position));
  const desiredTarget = useRef(new THREE.Vector3(...CAMERA_WAYPOINTS.overview.target));
  const lastReportTime = useRef(0);

  useEffect(() => {
    const wp = CAMERA_WAYPOINTS[activeSection];
    camera.position.set(...wp.position);
    currentTarget.current.set(...wp.target);
    camera.lookAt(currentTarget.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useFrame((state, delta) => {
    if (onCameraMove && state.clock.elapsedTime - lastReportTime.current > 0.25) {
      lastReportTime.current = state.clock.elapsedTime;
      onCameraMove([
        Number(camera.position.x.toFixed(2)),
        Number(camera.position.y.toFixed(2)),
        Number(camera.position.z.toFixed(2)),
      ]);
    }

    if (cameraMode === 'orbit') return;

    const wp = CAMERA_WAYPOINTS[activeSection];
    const parallaxScale = reducedMotion ? 0 : activeSection === 'overview' ? 0.085 : 0.035;

    desiredPos.current.set(
      wp.position[0] + state.pointer.x * parallaxScale,
      wp.position[1] + state.pointer.y * (parallaxScale * 0.55),
      wp.position[2]
    );
    desiredTarget.current.set(
      wp.target[0] + state.pointer.x * (parallaxScale * 0.2),
      wp.target[1] + state.pointer.y * (parallaxScale * 0.15),
      wp.target[2]
    );

    const smoothLambda = reducedMotion ? 18 : 4.2;
    const clampedDelta = Math.min(delta, 0.1);

    camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredPos.current.x, smoothLambda, clampedDelta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredPos.current.y, smoothLambda, clampedDelta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredPos.current.z, smoothLambda, clampedDelta);

    currentTarget.current.x = THREE.MathUtils.damp(currentTarget.current.x, desiredTarget.current.x, smoothLambda, clampedDelta);
    currentTarget.current.y = THREE.MathUtils.damp(currentTarget.current.y, desiredTarget.current.y, smoothLambda, clampedDelta);
    currentTarget.current.z = THREE.MathUtils.damp(currentTarget.current.z, desiredTarget.current.z, smoothLambda, clampedDelta);

    camera.lookAt(currentTarget.current);
  });

  return null;
}
