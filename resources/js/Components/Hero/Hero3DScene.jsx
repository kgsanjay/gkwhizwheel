import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { MeshDistortMaterial } from '@react-three/drei';
import * as THREE from 'three';

function SculpturalCenterpiece({ isMobile, isDark, reducedMotion }) {
    const groupRef = useRef(null);
    const ringRef = useRef(null);
    const shellRef = useRef(null);

    useFrame((state, delta) => {
        if (reducedMotion || !groupRef.current) return;
        const targetX = state.pointer.y * 0.25;
        const targetY = state.pointer.x * 0.35;
        groupRef.current.rotation.x = THREE.MathUtils.damp(groupRef.current.rotation.x, targetX, 3.5, delta);
        groupRef.current.rotation.y = THREE.MathUtils.damp(groupRef.current.rotation.y, targetY + state.clock.elapsedTime * 0.14, 3.5, delta);

        if (ringRef.current) {
            ringRef.current.rotation.z += delta * 0.28;
            ringRef.current.rotation.x = Math.PI / 3 + Math.sin(state.clock.elapsedTime * 0.5) * 0.08;
        }
        if (shellRef.current) {
            shellRef.current.rotation.y -= delta * 0.12;
        }
    });

    const coreDetail = isMobile ? 2 : 4;
    const shellDetail = isMobile ? 1 : 2;
    const torusSegments = isMobile ? 48 : 96;

    return (
        <group ref={groupRef} position={[isMobile ? 0.6 : 1.75, 0.05, 0]} scale={isMobile ? 0.72 : 1}>
            {/* Dark-metallic / chrome distorted core */}
            <mesh>
                <icosahedronGeometry args={[1.15, coreDetail]} />
                <MeshDistortMaterial
                    color={isDark ? '#1e293b' : '#334155'}
                    emissive={isDark ? '#0f172a' : '#1e293b'}
                    emissiveIntensity={0.25}
                    roughness={0.2}
                    metalness={0.88}
                    distort={reducedMotion ? 0 : 0.28}
                    speed={reducedMotion ? 0 : 1.6}
                />
            </mesh>

            {/* Wireframe outer shell */}
            <mesh ref={shellRef}>
                <icosahedronGeometry args={[1.48, shellDetail]} />
                <meshBasicMaterial
                    color={isDark ? '#38bdf8' : '#0f766e'}
                    wireframe
                    transparent
                    opacity={isDark ? 0.22 : 0.16}
                />
            </mesh>

            {/* Glowing orbital torus ring */}
            <mesh ref={ringRef} rotation={[Math.PI / 3, 0.2, 0]}>
                <torusGeometry args={[2.0, 0.025, 16, torusSegments]} />
                <meshStandardMaterial
                    color="#f59e0b"
                    emissive="#f59e0b"
                    emissiveIntensity={1.35}
                    roughness={0.2}
                    metalness={0.8}
                />
            </mesh>
        </group>
    );
}

function AmbientParticles({ count, isDark, reducedMotion }) {
    const pointsRef = useRef(null);

    const positions = useMemo(() => {
        const arr = new Float32Array(count * 3);
        for (let i = 0; i < count; i += 1) {
            // Deterministic pseudo-random distribution for SSR/hydration stability
            const seed1 = Math.sin(i * 12.9898) * 43758.5453;
            const seed2 = Math.sin(i * 78.233) * 43758.5453;
            const seed3 = Math.sin(i * 39.425) * 43758.5453;
            const r1 = seed1 - Math.floor(seed1);
            const r2 = seed2 - Math.floor(seed2);
            const r3 = seed3 - Math.floor(seed3);

            arr[i * 3] = (r1 - 0.5) * 11;
            arr[i * 3 + 1] = (r2 - 0.5) * 6.5;
            arr[i * 3 + 2] = (r3 - 0.5) * 4.5 - 1;
        }
        return arr;
    }, [count]);

    useFrame((state, delta) => {
        if (reducedMotion || !pointsRef.current) return;
        pointsRef.current.rotation.y = THREE.MathUtils.damp(
            pointsRef.current.rotation.y,
            state.pointer.x * 0.14 + state.clock.elapsedTime * 0.025,
            2.5,
            delta
        );
        pointsRef.current.rotation.x = THREE.MathUtils.damp(
            pointsRef.current.rotation.x,
            -state.pointer.y * 0.1,
            2.5,
            delta
        );
    });

    return (
        <points ref={pointsRef}>
            <bufferGeometry>
                <bufferAttribute
                    attach="attributes-position"
                    count={count}
                    array={positions}
                    itemSize={3}
                />
            </bufferGeometry>
            <pointsMaterial
                size={0.032}
                color={isDark ? '#7dd3fc' : '#0d9488'}
                transparent
                opacity={isDark ? 0.55 : 0.38}
                sizeAttenuation
            />
        </points>
    );
}

export default function Hero3DScene({ isMobile, isDark, inView, reducedMotion }) {
    const particleCount = isMobile ? 450 : 1100;
    const frameloop = reducedMotion ? 'demand' : (inView ? 'always' : 'never');

    return (
        <Canvas
            dpr={isMobile ? [1, 1.5] : [1, 2]}
            frameloop={frameloop}
            camera={{ position: [0, 0, 5.2], fov: 45 }}
            gl={{ alpha: true, antialias: !isMobile, powerPreference: 'high-performance' }}
            style={{ width: '100%', height: '100%', pointerEvents: 'none' }}
        >
            <ambientLight intensity={isDark ? 0.7 : 0.9} />
            <directionalLight position={[4, 5, 4]} intensity={1.8} color="#ffffff" />
            <pointLight position={[-4, -2, 3]} intensity={1.4} color="#f59e0b" />
            <pointLight position={[3, 2, -2]} intensity={1.1} color="#38bdf8" />

            <SculpturalCenterpiece isMobile={isMobile} isDark={isDark} reducedMotion={reducedMotion} />
            <AmbientParticles count={particleCount} isDark={isDark} reducedMotion={reducedMotion} />
        </Canvas>
    );
}
