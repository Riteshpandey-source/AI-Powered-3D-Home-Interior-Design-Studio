import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Eye, RotateCw, Box, Sun, Grid } from 'lucide-react';

interface ModelViewer3DProps {
  modelUrl?: string;
  className?: string;
  autoRotateDefault?: boolean;
}

export const ModelViewer3D: React.FC<ModelViewer3DProps> = ({
  modelUrl,
  className = '',
  autoRotateDefault = true,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [wireframe, setWireframe] = useState<boolean>(false);
  const [autoRotate, setAutoRotate] = useState<boolean>(autoRotateDefault);
  const [showGrid, setShowGrid] = useState<boolean>(true);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const materialsRef = useRef<THREE.MeshStandardMaterial[]>([]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Dimensions
    const width = container.clientWidth || 600;
    const height = container.clientHeight || 450;

    // 1. Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(0x0f111e);

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(4, 3, 5);

    // 3. Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // 4. Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 1.2);
    dirLight1.position.set(5, 10, 7);
    dirLight1.castShadow = true;
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0x818cf8, 0.6);
    dirLight2.position.set(-5, -5, -5);
    scene.add(dirLight2);

    // 5. Grid Helper
    const gridHelper = new THREE.GridHelper(10, 20, 0x4f46e5, 0x232644);
    gridHelper.position.y = -0.01;
    scene.add(gridHelper);

    // 6. Architectural Sample Geometry (Modern Minimalist Armchair & Table)
    const group = new THREE.Group();

    const sofaMaterial = new THREE.MeshStandardMaterial({
      color: 0x4f46e5,
      roughness: 0.4,
      metalness: 0.1,
    });
    const woodMaterial = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.6,
      metalness: 0.05,
    });
    const stoneMaterial = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.2,
      metalness: 0.1,
    });
    materialsRef.current = [sofaMaterial, woodMaterial, stoneMaterial];

    // Cushion
    const seatGeo = new THREE.BoxGeometry(2, 0.4, 1.8);
    const seatMesh = new THREE.Mesh(seatGeo, sofaMaterial);
    seatMesh.position.set(0, 0.5, 0);
    seatMesh.castShadow = true;
    group.add(seatMesh);

    // Backrest
    const backGeo = new THREE.BoxGeometry(2, 1.2, 0.3);
    const backMesh = new THREE.Mesh(backGeo, sofaMaterial);
    backMesh.position.set(0, 1.1, -0.75);
    backMesh.castShadow = true;
    group.add(backMesh);

    // Left Armrest
    const armGeo = new THREE.BoxGeometry(0.3, 0.7, 1.8);
    const armLeft = new THREE.Mesh(armGeo, sofaMaterial);
    armLeft.position.set(-1.05, 0.85, 0);
    group.add(armLeft);

    // Right Armrest
    const armRight = new THREE.Mesh(armGeo, sofaMaterial);
    armRight.position.set(1.05, 0.85, 0);
    group.add(armRight);

    // Legs
    const legGeo = new THREE.CylinderGeometry(0.04, 0.03, 0.5, 16);
    const legPositions = [
      [-0.9, 0.25, -0.7],
      [0.9, 0.25, -0.7],
      [-0.9, 0.25, 0.7],
      [0.9, 0.25, 0.7],
    ];
    legPositions.forEach(([x, y, z]) => {
      const leg = new THREE.Mesh(legGeo, woodMaterial);
      leg.position.set(x, y, z);
      group.add(leg);
    });

    scene.add(group);

    // 7. Interactive Orbit (Simple pointer rotation)
    let isPointerDown = false;
    let prevX = 0;
    let prevY = 0;

    const onPointerDown = (e: MouseEvent) => {
      isPointerDown = true;
      prevX = e.clientX;
      prevY = e.clientY;
    };

    const onPointerMove = (e: MouseEvent) => {
      if (!isPointerDown) return;
      const deltaX = e.clientX - prevX;
      const deltaY = e.clientY - prevY;
      group.rotation.y += deltaX * 0.01;
      group.rotation.x += deltaY * 0.005;
      prevX = e.clientX;
      prevY = e.clientY;
    };

    const onPointerUp = () => {
      isPointerDown = false;
    };

    container.addEventListener('mousedown', onPointerDown);
    window.addEventListener('mousemove', onPointerMove);
    window.addEventListener('mouseup', onPointerUp);

    // Wheel zoom
    const onWheel = (e: WheelEvent) => {
      camera.position.z += e.deltaY * 0.005;
      camera.position.z = Math.max(2, Math.min(12, camera.position.z));
      e.preventDefault();
    };
    container.addEventListener('wheel', onWheel, { passive: false });

    // 8. Animation Loop
    let animId: number;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      if (autoRotate && !isPointerDown) {
        group.rotation.y += 0.005;
      }
      camera.lookAt(0, 0.7, 0);
      renderer.render(scene, camera);
    };
    animate();

    // 9. Resize Observer
    const handleResize = () => {
      if (!container) return;
      const newW = container.clientWidth;
      const newH = container.clientHeight;
      camera.aspect = newW / newH;
      camera.updateProjectionMatrix();
      renderer.setSize(newW, newH);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animId);
      container.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('mouseup', onPointerUp);
      container.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Update wireframe mode
  useEffect(() => {
    materialsRef.current.forEach(mat => {
      mat.wireframe = wireframe;
    });
  }, [wireframe]);

  return (
    <div className={`relative flex flex-col rounded-2xl overflow-hidden glass-card shadow-2xl ${className}`}>
      {/* 3D Canvas Mount */}
      <div
        ref={mountRef}
        className="w-full h-[450px] cursor-grab active:cursor-grabbing select-none"
      />

      {/* Floating 3D Controls */}
      <div className="absolute top-4 right-4 z-20 flex flex-col gap-2 p-2 rounded-xl bg-black/60 backdrop-blur-md border border-white/10 shadow-lg">
        <button
          type="button"
          onClick={() => setAutoRotate(!autoRotate)}
          title="Toggle Auto Rotation"
          className={`p-2 rounded-lg text-xs font-medium transition-colors ${
            autoRotate ? 'bg-brand-600 text-white' : 'text-gray-300 hover:bg-white/10'
          }`}
        >
          <RotateCw className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => setWireframe(!wireframe)}
          title="Toggle Wireframe"
          className={`p-2 rounded-lg text-xs font-medium transition-colors ${
            wireframe ? 'bg-brand-600 text-white' : 'text-gray-300 hover:bg-white/10'
          }`}
        >
          <Box className="w-4 h-4" />
        </button>
      </div>

      {/* Footer Info */}
      <div className="p-3 bg-black/40 border-t border-white/10 flex items-center justify-between text-xs text-gray-400">
        <span>Three.js WebGL Engine</span>
        <span className="flex items-center gap-1.5">
          <Eye className="w-3.5 h-3.5 text-brand-400" /> Click and drag to orbit &bull; Scroll to zoom
        </span>
      </div>
    </div>
  );
};
