"use client";
import { Canvas, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { Group } from "three";
function Sculpture() {
  const group = useRef<Group>(null);
  const { invalidate, gl } = useThree();
  useEffect(() => {
    let visible = true;
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    intersection.observe(gl.domElement);
    const move = (event: PointerEvent) => {
      if (document.hidden || !visible || !group.current) return;
      group.current.rotation.y =
        (event.clientX / window.innerWidth - 0.5) * 0.14;
      group.current.rotation.x =
        (event.clientY / window.innerHeight - 0.5) * 0.07;
      invalidate();
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      intersection.disconnect();
    };
  }, [invalidate, gl]);
  return (
    <group ref={group} rotation={[0, 0, -0.22]}>
      <mesh>
        <cylinderGeometry args={[0.53, 0.57, 2.65, 64]} />
        <meshStandardMaterial
          color="#a4a4a6"
          metalness={0.72}
          roughness={0.34}
        />
      </mesh>
      {Array.from({ length: 20 }, (_, i) => {
        const angle = (i / 20) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(angle) * 0.53, 0, Math.sin(angle) * 0.53]}
          >
            <cylinderGeometry args={[0.072, 0.08, 2.6, 12]} />
            <meshStandardMaterial
              color="#d4d2cf"
              metalness={0.7}
              roughness={0.3}
            />
          </mesh>
        );
      })}
      {[-1.4, 1.4].map((y) => (
        <group key={y} position={[0, y, 0]}>
          <mesh>
            <cylinderGeometry args={[0.76, 0.76, 0.14, 64]} />
            <meshStandardMaterial
              color="#c9c7c4"
              metalness={0.78}
              roughness={0.27}
            />
          </mesh>
          <mesh
            position={[0, y > 0 ? -0.12 : 0.12, 0]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <torusGeometry args={[0.6, 0.1, 12, 64]} />
            <meshStandardMaterial
              color="#c9c7c4"
              metalness={0.7}
              roughness={0.3}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
export default function ColumnScene({ onFailure }: { onFailure: () => void }) {
  return (
    <Canvas
      dpr={[1, 1.4]}
      camera={{ position: [3.1, 1.3, 5], fov: 35 }}
      frameloop="demand"
      gl={{ alpha: true, antialias: true, preserveDrawingBuffer: true }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener("webglcontextlost", onFailure, {
          once: true,
        });
      }}
      fallback={null}
    >
      <ambientLight intensity={1.3} />
      <directionalLight position={[2, 4, 5]} intensity={4} />
      <directionalLight position={[-3, 1, 2]} intensity={2} />
      <Sculpture />
    </Canvas>
  );
}
