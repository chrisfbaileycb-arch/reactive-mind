/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  Float,
  MeshDistortMaterial,
  Sphere,
  Torus,
  Cylinder,
  Stars,
  Environment,
  Box,
} from '@react-three/drei';
import * as THREE from 'three';

const _projAnchorVec = new THREE.Vector3();
const _projCenterVec = new THREE.Vector3();

export interface QuantumClusterNode {
  id: string;
  title: string;
  count: number;
  color: string;
  position: [number, number, number];
  scale: number;
}

export const DEFAULT_QUANTUM_CLUSTERS: QuantumClusterNode[] = [
  {
    id: 'work',
    title: 'Work',
    count: 4,
    color: '#EC4899', // Pink color theme for Work cluster
    position: [0, 0, 0],
    scale: 1.2,
  },
  {
    id: 'personal',
    title: 'Personal',
    count: 5,
    color: '#F97316',
    position: [-2.8, 0.9, -1.5],
    scale: 0.72,
  },
  {
    id: 'skills',
    title: 'Skills',
    count: 4,
    color: '#10B981',
    position: [2.8, 0.8, -1.8],
    scale: 0.68,
  },
  {
    id: 'storage',
    title: 'Storage',
    count: 4,
    color: '#8B5CF6',
    position: [2.4, -1.1, -2.2],
    scale: 0.65,
  },
];

const RendererSetupAndCleanup: React.FC = () => {
  const { gl, scene } = useThree();

  useEffect(() => {
    gl.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    return () => {
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) {
          mesh.geometry.dispose();
        }
        if (mesh.material) {
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material.dispose();
          }
        }
      });
    };
  }, [gl, scene]);

  return null;
};

const QuantumParticle = ({
  id,
  position,
  color,
  scale = 1,
  coordinateOverridesRef,
  livePositionsRef,
}: {
  id: string;
  position: [number, number, number];
  color: string;
  scale?: number;
  coordinateOverridesRef?: React.MutableRefObject<Record<string, [number, number, number]>>;
  livePositionsRef?: React.MutableRefObject<Record<string, THREE.Vector3>>;
}) => {
  const ref = useRef<THREE.Mesh>(null);
  const currentPosRef = useRef<THREE.Vector3>(new THREE.Vector3(...position));

  useFrame((state, delta) => {
    if (ref.current) {
      const t = state.clock.getElapsedTime();
      const override = coordinateOverridesRef?.current?.[id];
      const baseX = override ? override[0] : position[0];
      const baseY = override ? override[1] : position[1];
      const baseZ = override ? override[2] : position[2];

      currentPosRef.current.x = THREE.MathUtils.damp(currentPosRef.current.x, baseX, 5, delta);
      currentPosRef.current.y = THREE.MathUtils.damp(
        currentPosRef.current.y,
        baseY + Math.sin(t * 2 + baseX) * 0.2,
        5,
        delta
      );
      currentPosRef.current.z = THREE.MathUtils.damp(currentPosRef.current.z, baseZ, 5, delta);

      ref.current.position.copy(currentPosRef.current);
      ref.current.rotation.x = t * 0.5;
      ref.current.rotation.z = t * 0.3;

      if (livePositionsRef) {
        if (!livePositionsRef.current[id]) {
          livePositionsRef.current[id] = new THREE.Vector3();
        }
        livePositionsRef.current[id].copy(currentPosRef.current);
      }
    }
  });

  return (
    <Sphere ref={ref} args={[1, 32, 32]} position={position} scale={scale}>
      <MeshDistortMaterial
        color={color}
        envMapIntensity={1}
        clearcoat={1}
        clearcoatRoughness={0}
        metalness={0.5}
        distort={0.4}
        speed={2}
      />
    </Sphere>
  );
};

/**
 * Projects 3D cluster sphere positions into 2D screen anchor coordinates
 * regardless of sphere scale or Z-depth.
 */
const QuantumClusterLabelProjector: React.FC<{
  clusters: QuantumClusterNode[];
  livePositionsRef: React.MutableRefObject<Record<string, THREE.Vector3>>;
  anchorDomRefs: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
}> = ({ clusters, livePositionsRef, anchorDomRefs }) => {
  const { camera, size } = useThree();

  useFrame(() => {
    for (let i = 0; i < clusters.length; i++) {
      const cluster = clusters[i];
      const el = anchorDomRefs.current[cluster.id];
      if (!el) continue;

      const livePos = livePositionsRef.current[cluster.id];
      const cx = livePos ? livePos.x : cluster.position[0];
      const cy = livePos ? livePos.y : cluster.position[1];
      const cz = livePos ? livePos.z : cluster.position[2];

      // Calculate anchor above sphere regardless of sphere radius or depth
      const anchorOffsetY = Math.max(cluster.scale, 0.55) + 0.38;

      _projCenterVec.set(cx, cy, cz).applyMatrix4(camera.matrixWorldInverse);
      const isInFrontOfCamera = _projCenterVec.z < -0.05;

      _projAnchorVec.set(cx, cy + anchorOffsetY, cz);
      _projAnchorVec.project(camera);

      if (!isInFrontOfCamera || !Number.isFinite(_projAnchorVec.x) || !Number.isFinite(_projAnchorVec.y)) {
        el.style.opacity = '0';
        continue;
      }

      const rawX = (_projAnchorVec.x * 0.5 + 0.5) * size.width;
      const rawY = (-_projAnchorVec.y * 0.5 + 0.5) * size.height;
      const safeX = THREE.MathUtils.clamp(rawX, 64, Math.max(64, size.width - 64));
      const safeY = THREE.MathUtils.clamp(rawY, 64, Math.max(64, size.height - 54));

      el.style.opacity = '1';
      el.style.transform = `translate3d(${safeX.toFixed(1)}px, ${safeY.toFixed(1)}px, 0) translate(-50%, -50%)`;
    }
  });

  return null;
};

const MacroscopicWave = () => {
  const ref = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (ref.current) {
      const t = state.clock.getElapsedTime();
      ref.current.rotation.x = Math.sin(t * 0.2) * 0.2;
      ref.current.rotation.y = t * 0.1;
    }
  });

  return (
    <Torus ref={ref} args={[3, 0.1, 16, 100]} rotation={[Math.PI / 2, 0, 0]}>
      <meshStandardMaterial
        color="#C5A059"
        emissive="#C5A059"
        emissiveIntensity={0.5}
        transparent
        opacity={0.6}
        wireframe
      />
    </Torus>
  );
};

export const HeroScene: React.FC<{
  coordinateOverridesRef?: React.MutableRefObject<Record<string, [number, number, number]>>;
  clusters?: QuantumClusterNode[];
}> = ({ coordinateOverridesRef, clusters = DEFAULT_QUANTUM_CLUSTERS }) => {
  const livePositionsRef = useRef<Record<string, THREE.Vector3>>({});
  const anchorDomRefs = useRef<Record<string, HTMLDivElement | null>>({});

  return (
    <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 0, 6.5], fov: 45 }}
        onCreated={({ gl }) => {
          gl.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        }}
      >
        <RendererSetupAndCleanup />
        <ambientLight intensity={0.65} />
        <pointLight position={[10, 10, 10]} intensity={1.2} />

        <Float speed={1.5} rotationIntensity={0.2} floatIntensity={0.5}>
          {clusters.map((cluster) => (
            <QuantumParticle
              key={cluster.id}
              id={cluster.id}
              position={cluster.position}
              color={cluster.color}
              scale={cluster.scale}
              coordinateOverridesRef={coordinateOverridesRef}
              livePositionsRef={livePositionsRef}
            />
          ))}
          <MacroscopicWave />
        </Float>

        <QuantumClusterLabelProjector
          clusters={clusters}
          livePositionsRef={livePositionsRef}
          anchorDomRefs={anchorDomRefs}
        />

        <Environment preset="city" />
        <Stars radius={100} depth={50} count={1000} factor={4} saturation={0} fade speed={1} />
      </Canvas>

      {/* 2D Projected Label Anchor Layer for Work (Pink), Personal, Skills, and Storage */}
      <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden">
        {clusters.map((cluster) => {
          const explicitTitle = cluster.id === 'work' ? 'Work' : cluster.title || 'Cluster';
          const badgeColor = cluster.id === 'work' ? '#EC4899' : cluster.color;
          return (
            <div
              key={cluster.id}
              ref={(el) => {
                anchorDomRefs.current[cluster.id] = el;
              }}
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                borderColor: badgeColor,
              }}
              className="px-3.5 py-1.5 rounded-full bg-white/95 border text-slate-900 shadow-md whitespace-nowrap"
            >
              <div className="flex items-center gap-2">
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: badgeColor }}
                />
                <span className="font-display font-bold text-xs tracking-tight text-slate-900">
                  {explicitTitle}
                </span>
                <span
                  className="px-1.5 py-0.5 rounded-full text-[11px] font-bold tabular-nums"
                  style={{
                    backgroundColor: `${badgeColor}18`,
                    color: badgeColor,
                  }}
                >
                  · {cluster.count}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const QuantumComputerScene: React.FC = () => {
  return (
    <div className="w-full h-full absolute inset-0">
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 0, 4.5], fov: 45 }}
        onCreated={({ gl }) => {
          gl.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        }}
      >
        <RendererSetupAndCleanup />
        <ambientLight intensity={1} />
        <spotLight position={[5, 5, 5]} angle={0.3} penumbra={1} intensity={2} color="#C5A059" />
        <pointLight position={[-5, -5, -5]} intensity={0.5} />
        <Environment preset="studio" />

        <Float rotationIntensity={0.4} floatIntensity={0.2} speed={1}>
          <group rotation={[0, 0, 0]} position={[0, 0.5, 0]}>
            <Cylinder args={[1.2, 1.2, 0.1, 64]} position={[0, 1, 0]}>
              <meshStandardMaterial color="#C5A059" metalness={1} roughness={0.15} />
            </Cylinder>

            <Cylinder args={[1, 1, 0.1, 64]} position={[0, 0.2, 0]}>
              <meshStandardMaterial color="#C5A059" metalness={1} roughness={0.15} />
            </Cylinder>

            <Cylinder args={[0.6, 0.6, 0.1, 64]} position={[0, -0.6, 0]}>
              <meshStandardMaterial color="#C5A059" metalness={1} roughness={0.15} />
            </Cylinder>

            <Cylinder args={[0.04, 0.04, 0.8, 16]} position={[0.5, 0.6, 0]}>
              <meshStandardMaterial color="#D1D5DB" metalness={0.8} roughness={0.2} />
            </Cylinder>
            <Cylinder args={[0.04, 0.04, 0.8, 16]} position={[-0.5, 0.6, 0]}>
              <meshStandardMaterial color="#D1D5DB" metalness={0.8} roughness={0.2} />
            </Cylinder>
            <Cylinder args={[0.04, 0.04, 0.8, 16]} position={[0, 0.6, 0.5]}>
              <meshStandardMaterial color="#D1D5DB" metalness={0.8} roughness={0.2} />
            </Cylinder>
            <Cylinder args={[0.04, 0.04, 0.8, 16]} position={[0, 0.6, -0.5]}>
              <meshStandardMaterial color="#D1D5DB" metalness={0.8} roughness={0.2} />
            </Cylinder>

            <Cylinder args={[0.03, 0.03, 0.8, 16]} position={[0.2, -0.2, 0]}>
              <meshStandardMaterial color="#D1D5DB" metalness={0.8} roughness={0.2} />
            </Cylinder>
            <Cylinder args={[0.03, 0.03, 0.8, 16]} position={[-0.2, -0.2, 0]}>
              <meshStandardMaterial color="#D1D5DB" metalness={0.8} roughness={0.2} />
            </Cylinder>

            <Torus args={[0.7, 0.015, 16, 64]} position={[0, -0.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <meshStandardMaterial color="#B87333" metalness={0.8} roughness={0.3} />
            </Torus>
            <Torus args={[0.3, 0.015, 16, 64]} position={[0, -1, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <meshStandardMaterial color="#B87333" metalness={0.8} roughness={0.3} />
            </Torus>

            <Box args={[0.2, 0.05, 0.2]} position={[0, -0.7, 0]}>
              <meshStandardMaterial color="#111" metalness={0.9} roughness={0.1} />
            </Box>
          </group>
        </Float>
      </Canvas>
    </div>
  );
};