import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import {
  RotateCcw,
  Maximize,
  Eye,
  Grid,
  Sun,
  Camera,
  Layers,
  Compass,
  Move,
  RotateCw,
  Trash2,
  Plus,
  Sliders,
  CheckCircle2,
  Sparkles
} from 'lucide-react';
import type { RoomDimensions, WallOpening, FurnitureItem, RoomMaterials, RoomLighting } from '../../types/room';
import { assetLoader } from '../../services/assetLoader';

export type CameraPresetType =
  | 'entrance'
  | 'front_wall'
  | 'right_wall'
  | 'entrance_wall'
  | 'left_wall'
  | 'corner_front_left'
  | 'corner_front_right'
  | 'corner_rear_left'
  | 'corner_rear_right'
  | 'drone_top'
  | 'dollhouse'
  | 'free';

interface Room3DViewerProps {
  dimensions: RoomDimensions;
  materials: RoomMaterials;
  openings: WallOpening[];
  furniture: FurnitureItem[];
  lighting: RoomLighting;
  selectedFurnitureId?: string | null;
  onSelectFurniture?: (id: string | null) => void;
  onUpdateFurniture?: (items: FurnitureItem[]) => void;
  onAddFurnitureFromCatalog?: (catalogItem: any, dropPos?: [number, number, number]) => void;
  onCaptureScreenshot?: (dataUrl: string, presetName: string) => void;
  className?: string;
  isDollhouse?: boolean;
  onToggleDollhouse?: () => void;
}

export const Room3DViewer: React.FC<Room3DViewerProps> = ({
  dimensions,
  materials,
  openings,
  furniture,
  lighting,
  selectedFurnitureId,
  onSelectFurniture,
  onUpdateFurniture,
  onAddFurnitureFromCatalog,
  onCaptureScreenshot,
  className = '',
  isDollhouse = false,
  onToggleDollhouse
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [activePreset, setActivePreset] = useState<CameraPresetType>('entrance');
  const [isFirstPerson, setIsFirstPerson] = useState<boolean>(false);
  const [showGrid, setShowGrid] = useState<boolean>(false);
  const [cleanRenderMode, setCleanRenderMode] = useState<boolean>(false);
  const [autoRotate, setAutoRotate] = useState<boolean>(false);
  const [viewMode360, setViewMode360] = useState<boolean>(false);

  // Three.js internal references
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const roomGroupRef = useRef<THREE.Group | null>(null);
  const furnitureGroupRef = useRef<THREE.Group | null>(null);
  const lightsGroupRef = useRef<THREE.Group | null>(null);
  const ceilingMeshRef = useRef<THREE.Mesh | null>(null);
  const gridHelperRef = useRef<THREE.GridHelper | null>(null);

  // Camera animation / target state
  const targetCamPos = useRef<THREE.Vector3>(new THREE.Vector3(0, 1.6, 2.8));
  const targetCamLook = useRef<THREE.Vector3>(new THREE.Vector3(0, 1.4, -1.0));
  const currentCamLook = useRef<THREE.Vector3>(new THREE.Vector3(0, 1.4, -1.0));

  // Pointer interaction state
  const isPointerDown = useRef<boolean>(false);
  const pointerButton = useRef<number>(0);
  const prevPointer = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const pointerDownPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const onSelectFurnitureRef = useRef(onSelectFurniture);
  useEffect(() => {
    onSelectFurnitureRef.current = onSelectFurniture;
  }, [onSelectFurniture]);
  const orbitSpherical = useRef<{ radius: number; theta: number; phi: number }>({
    radius: 7.5,
    theta: 0,
    phi: Math.PI / 3.2
  });
  const orbitTarget = useRef<THREE.Vector3>(new THREE.Vector3(0, 1.4, 0));

  // First-Person Walkthrough Position
  const fpPos = useRef<THREE.Vector3>(new THREE.Vector3(0, 1.65, dimensions.length / 2 - 0.6));
  const fpYaw = useRef<number>(0);
  const fpPitch = useRef<number>(0);

  // --- 1. Procedural Texture Generators for Ultra-Realistic PBR Surfaces ---
  const generateFloorCanvas = useCallback((type: string) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d')!;

    if (type === 'calacatta_marble') {
      ctx.fillStyle = '#f8f6f0';
      ctx.fillRect(0, 0, 1024, 1024);
      // Marble veins
      ctx.strokeStyle = '#d5cebd';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(100, 0);
      ctx.bezierCurveTo(300, 400, 600, 500, 950, 1024);
      ctx.stroke();
      ctx.strokeStyle = '#c4bca9';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(800, 0);
      ctx.bezierCurveTo(700, 300, 400, 700, 100, 1024);
      ctx.stroke();
    } else if (type === 'herringbone_oak') {
      ctx.fillStyle = '#b8895b';
      ctx.fillRect(0, 0, 1024, 1024);
      ctx.strokeStyle = '#8d633b';
      ctx.lineWidth = 3;
      // Draw Herringbone planks
      for (let y = 0; y < 1024; y += 64) {
        for (let x = 0; x < 1024; x += 128) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + 64, y + 64);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(x + 64, y + 64);
          ctx.lineTo(x + 128, y);
          ctx.stroke();
        }
      }
    } else if (type === 'polished_concrete') {
      ctx.fillStyle = '#8f9298';
      ctx.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < 2000; i++) {
        const x = Math.random() * 1024;
        const y = Math.random() * 1024;
        const c = Math.floor(Math.random() * 40) + 120;
        ctx.fillStyle = `rgba(${c},${c},${c},0.15)`;
        ctx.fillRect(x, y, 4, 4);
      }
    } else {
      // Default: Luxury Natural Oak Planks
      ctx.fillStyle = '#cb9d6d';
      ctx.fillRect(0, 0, 1024, 1024);
      ctx.strokeStyle = '#9e7347';
      ctx.lineWidth = 2;
      for (let y = 0; y < 1024; y += 128) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(1024, y);
        ctx.stroke();
      }
      for (let y = 0; y < 1024; y += 128) {
        const offset = (y / 128) % 2 === 0 ? 0 : 256;
        for (let x = offset; x < 1024; x += 512) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + 128);
          ctx.stroke();
        }
      }
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(4, 4);
    return texture;
  }, []);

  // --- 2. Camera Preset Positioning ---
  const applyCameraPreset = useCallback((preset: CameraPresetType) => {
    setActivePreset(preset);
    const halfW = dimensions.width / 2;
    const halfL = dimensions.length / 2;
    const h = dimensions.height;

    switch (preset) {
      case 'entrance':
        setIsFirstPerson(false);
        targetCamPos.current.set(0, 1.65, halfL - 0.4);
        targetCamLook.current.set(0, 1.4, -halfL + 0.8);
        orbitTarget.current.set(0, 1.4, 0);
        break;

      case 'front_wall': // Face north
        setIsFirstPerson(false);
        targetCamPos.current.set(0, 1.6, halfL - 0.8);
        targetCamLook.current.set(0, 1.5, -halfL);
        break;

      case 'right_wall': // Face east
        setIsFirstPerson(false);
        targetCamPos.current.set(-halfW + 0.8, 1.6, 0);
        targetCamLook.current.set(halfW, 1.5, 0);
        break;

      case 'entrance_wall': // Face south
        setIsFirstPerson(false);
        targetCamPos.current.set(0, 1.6, -halfL + 0.8);
        targetCamLook.current.set(0, 1.5, halfL);
        break;

      case 'left_wall': // Face west
        setIsFirstPerson(false);
        targetCamPos.current.set(halfW - 0.8, 1.6, 0);
        targetCamLook.current.set(-halfW, 1.5, 0);
        break;

      case 'corner_front_left':
        setIsFirstPerson(false);
        targetCamPos.current.set(-halfW + 0.6, 1.65, -halfL + 0.6);
        targetCamLook.current.set(halfW - 0.6, 1.3, halfL - 0.6);
        break;

      case 'corner_front_right':
        setIsFirstPerson(false);
        targetCamPos.current.set(halfW - 0.6, 1.65, -halfL + 0.6);
        targetCamLook.current.set(-halfW + 0.6, 1.3, halfL - 0.6);
        break;

      case 'corner_rear_left':
        setIsFirstPerson(false);
        targetCamPos.current.set(-halfW + 0.6, 1.65, halfL - 0.6);
        targetCamLook.current.set(halfW - 0.6, 1.3, -halfL + 0.6);
        break;

      case 'corner_rear_right':
        setIsFirstPerson(false);
        targetCamPos.current.set(halfW - 0.6, 1.65, halfL - 0.6);
        targetCamLook.current.set(-halfW + 0.6, 1.3, -halfL + 0.6);
        break;

      case 'drone_top':
        setIsFirstPerson(false);
        targetCamPos.current.set(0, h * 2.8, 0.01);
        targetCamLook.current.set(0, 0, 0);
        break;

      case 'dollhouse':
        setIsFirstPerson(false);
        targetCamPos.current.set(halfW * 1.5, h * 1.8, halfL * 1.8);
        targetCamLook.current.set(0, 1.0, 0);
        break;

      case 'free':
        setIsFirstPerson(false);
        break;
    }
  }, [dimensions]);

  // --- 3. Scene Initialization & WebGL Lifecycle ---
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 560;

    // A. Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(0x160c10); // Warm luxury dark neutral background

    // B. Camera
    const camera = new THREE.PerspectiveCamera(52, width / height, 0.1, 100);
    camera.position.copy(targetCamPos.current);
    cameraRef.current = camera;

    // C. WebGL Renderer with High-Precision Shadows & Color Grading
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true, // Needed for crisp screenshot capture
      powerPreference: 'high-performance'
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    rendererRef.current = renderer;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // D. Groups
    const roomGroup = new THREE.Group();
    scene.add(roomGroup);
    roomGroupRef.current = roomGroup;

    const furnitureGroup = new THREE.Group();
    scene.add(furnitureGroup);
    furnitureGroupRef.current = furnitureGroup;

    const lightsGroup = new THREE.Group();
    scene.add(lightsGroup);
    lightsGroupRef.current = lightsGroup;

    // E. Grid
    const maxDim = Math.max(dimensions.width, dimensions.length);
    const gridHelper = new THREE.GridHelper(maxDim * 1.5, 20, 0xd4af37, 0x3d2830);
    gridHelper.position.y = 0.005;
    gridHelper.visible = showGrid;
    scene.add(gridHelper);
    gridHelperRef.current = gridHelper;

    // F. Animation Loop
    let animId: number;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const delta = clock.getDelta();

      if (autoRotate && !isPointerDown.current && !isFirstPerson) {
        orbitSpherical.current.theta += 0.006;
        const x = orbitTarget.current.x + orbitSpherical.current.radius * Math.sin(orbitSpherical.current.phi) * Math.sin(orbitSpherical.current.theta);
        const y = orbitTarget.current.y + orbitSpherical.current.radius * Math.cos(orbitSpherical.current.phi);
        const z = orbitTarget.current.z + orbitSpherical.current.radius * Math.sin(orbitSpherical.current.phi) * Math.cos(orbitSpherical.current.theta);
        targetCamPos.current.set(x, y, z);
      }

      // Smooth camera interpolation
      if (!isFirstPerson) {
        camera.position.lerp(targetCamPos.current, 0.08);
        currentCamLook.current.lerp(targetCamLook.current, 0.08);
        camera.lookAt(currentCamLook.current);
      } else {
        camera.position.copy(fpPos.current);
        const lookDir = new THREE.Vector3(
          Math.sin(fpYaw.current) * Math.cos(fpPitch.current),
          Math.sin(fpPitch.current),
          -Math.cos(fpYaw.current) * Math.cos(fpPitch.current)
        );
        camera.lookAt(fpPos.current.clone().add(lookDir));
      }

      renderer.render(scene, camera);
    };
    animate();

    // G. Resize handler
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
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // --- 4. Reconstruct Room Architectural Shell (Walls, Openings, Floor, Ceiling) ---
  useEffect(() => {
    const roomGroup = roomGroupRef.current;
    if (!roomGroup) return;

    // Clear previous room geometry
    while (roomGroup.children.length > 0) {
      const obj = roomGroup.children[0];
      roomGroup.remove(obj);
      if ((obj as THREE.Mesh).geometry) (obj as THREE.Mesh).geometry.dispose();
    }

    const { width: W, length: L, height: H } = dimensions;
    const halfW = W / 2;
    const halfL = L / 2;
    const wallThick = 0.15; // 15cm architectural wall thickness

    // 1. FLOOR
    const floorTexture = generateFloorCanvas(materials.floor_type);
    const floorGeo = new THREE.PlaneGeometry(W, L);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTexture,
      roughness: 0.35,
      metalness: 0.08
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    roomGroup.add(floorMesh);

    // Baseboard Skirting Along Floor Perimeter
    const skirtingMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
    const skirtingH = 0.12;
    const skirtingThick = 0.02;

    // 2. CEILING (with Recessed Lighting Cove & Dollhouse transparency)
    const isCeilingHidden = isDollhouse || activePreset === 'dollhouse' || activePreset === 'drone_top';
    const ceilingGeo = new THREE.PlaneGeometry(W, L);
    const ceilingMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: isCeilingHidden ? 0.05 : 1.0
    });
    const ceilingMesh = new THREE.Mesh(ceilingGeo, ceilingMat);
    ceilingMesh.position.y = H;
    ceilingMesh.rotation.x = Math.PI / 2;
    roomGroup.add(ceilingMesh);
    ceilingMeshRef.current = ceilingMesh;

    // False ceiling drop box with ambient recessed glow
    if (materials.ceiling_type === 'recessed_warm' && !isCeilingHidden) {
      const coveW = W - 0.8;
      const coveL = L - 0.8;
      const coveGeo = new THREE.BoxGeometry(coveW, 0.08, coveL);
      const coveMat = new THREE.MeshStandardMaterial({
        color: 0xfaf8f5,
        roughness: 0.8
      });
      const coveMesh = new THREE.Mesh(coveGeo, coveMat);
      coveMesh.position.set(0, H - 0.04, 0);
      roomGroup.add(coveMesh);
    }

    // 3. WALLS
    const wallColorHex = parseInt(materials.wall_color.replace('#', '0x')) || 0xf4efea;
    const wallMat = new THREE.MeshStandardMaterial({
      color: wallColorHex,
      roughness: 0.85
    });

    // Accent wall coloring
    const accentColorHex = materials.accent_color ? parseInt(materials.accent_color.replace('#', '0x')) : 0x8b1828;
    const accentMat = new THREE.MeshStandardMaterial({
      color: accentColorHex,
      roughness: 0.7
    });

    // Wall 1: North Wall (Front - Opposite Entrance, z = -halfL)
    const northIsAccent = materials.accent_wall === 'north';
    const wallNGeo = new THREE.BoxGeometry(W, H, wallThick);
    const wallN = new THREE.Mesh(wallNGeo, northIsAccent ? accentMat : wallMat);
    wallN.position.set(0, H / 2, -halfL - wallThick / 2);
    wallN.receiveShadow = true;
    wallN.castShadow = true;
    roomGroup.add(wallN);

    // Wall 2: East Wall (Right, x = halfW)
    const eastIsAccent = materials.accent_wall === 'east';
    const wallEGeo = new THREE.BoxGeometry(wallThick, H, L);
    const wallE = new THREE.Mesh(wallEGeo, eastIsAccent ? accentMat : wallMat);
    wallE.position.set(halfW + wallThick / 2, H / 2, 0);
    wallE.receiveShadow = true;
    wallE.castShadow = true;
    roomGroup.add(wallE);

    // Wall 3: South Wall (Entrance, z = halfL)
    const southIsAccent = materials.accent_wall === 'south';
    const wallSGeo = new THREE.BoxGeometry(W, H, wallThick);
    const wallS = new THREE.Mesh(wallSGeo, southIsAccent ? accentMat : wallMat);
    wallS.position.set(0, H / 2, halfL + wallThick / 2);
    wallS.receiveShadow = true;
    wallS.castShadow = true;
    roomGroup.add(wallS);

    // Wall 4: West Wall (Left, x = -halfW)
    const westIsAccent = materials.accent_wall === 'west';
    const wallWGeo = new THREE.BoxGeometry(wallThick, H, L);
    const wallW = new THREE.Mesh(wallWGeo, westIsAccent ? accentMat : wallMat);
    wallW.position.set(-halfW - wallThick / 2, H / 2, 0);
    wallW.receiveShadow = true;
    wallW.castShadow = true;
    roomGroup.add(wallW);

    // 4. ARCHITECTURAL OPENINGS (Doors & Windows with frames)
    openings.forEach((op) => {
      if (op.type === 'door') {
        // Door Frame & Panel
        const doorFrameMat = new THREE.MeshStandardMaterial({ color: 0x3d2817, roughness: 0.4 });
        const doorPanelMat = new THREE.MeshStandardMaterial({ color: 0x5a3d24, roughness: 0.5 });
        const doorH = op.height_m || 2.1;
        const doorW = op.width_m || 0.95;

        let doorX = 0;
        let doorZ = 0;
        let doorRotY = 0;

        if (op.wall === 'south') {
          doorX = (op.position_pct - 0.5) * (W - doorW);
          doorZ = halfL - 0.02;
          doorRotY = 0;
        } else if (op.wall === 'north') {
          doorX = (op.position_pct - 0.5) * (W - doorW);
          doorZ = -halfL + 0.02;
          doorRotY = Math.PI;
        } else if (op.wall === 'west') {
          doorX = -halfW + 0.02;
          doorZ = (op.position_pct - 0.5) * (L - doorW);
          doorRotY = Math.PI / 2;
        } else if (op.wall === 'east') {
          doorX = halfW - 0.02;
          doorZ = (op.position_pct - 0.5) * (L - doorW);
          doorRotY = -Math.PI / 2;
        }

        const doorMesh = new THREE.Mesh(new THREE.BoxGeometry(doorW, doorH, 0.06), doorPanelMat);
        doorMesh.position.set(doorX, doorH / 2, doorZ);
        doorMesh.rotation.y = doorRotY;
        roomGroup.add(doorMesh);

        // Door frame trim
        const trimMesh = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.1, doorH + 0.05, 0.08), doorFrameMat);
        trimMesh.position.set(doorX, (doorH + 0.05) / 2, doorZ);
        trimMesh.rotation.y = doorRotY;
        roomGroup.add(trimMesh);

        // Metallic Handle
        const handle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.015, 0.015, 0.12, 16),
          new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.9, roughness: 0.2 })
        );
        handle.rotation.z = Math.PI / 2;
        handle.position.set(doorX, 1.0, doorZ);
        roomGroup.add(handle);
      } else if (op.type === 'window') {
        // Daylight Window Frame & Physical Transmission Glass
        const winW = op.width_m || 1.8;
        const winH = op.height_m || 1.4;
        const sillH = op.sill_height_m || 0.9;
        const frameMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.3 });
        const glassMat = new THREE.MeshPhysicalMaterial({
          color: 0xedf7fd,
          transparent: true,
          opacity: 0.45,
          roughness: 0.1,
          transmission: 0.9,
          ior: 1.5
        });

        let winX = 0;
        let winZ = 0;
        let rotY = 0;

        if (op.wall === 'north') {
          winX = (op.position_pct - 0.5) * (W - winW);
          winZ = -halfL + 0.02;
          rotY = 0;
        } else if (op.wall === 'south') {
          winX = (op.position_pct - 0.5) * (W - winW);
          winZ = halfL - 0.02;
          rotY = 0;
        } else if (op.wall === 'west') {
          winX = -halfW + 0.02;
          winZ = (op.position_pct - 0.5) * (L - winW);
          rotY = Math.PI / 2;
        } else if (op.wall === 'east') {
          winX = halfW - 0.02;
          winZ = (op.position_pct - 0.5) * (L - winW);
          rotY = Math.PI / 2;
        }

        const winFrame = new THREE.Mesh(new THREE.BoxGeometry(winW, winH, 0.04), frameMat);
        winFrame.position.set(winX, sillH + winH / 2, winZ);
        winFrame.rotation.y = rotY;
        roomGroup.add(winFrame);

        const glassPane = new THREE.Mesh(new THREE.BoxGeometry(winW - 0.1, winH - 0.1, 0.01), glassMat);
        glassPane.position.set(winX, sillH + winH / 2, winZ);
        glassPane.rotation.y = rotY;
        roomGroup.add(glassPane);
      }
    });
  }, [dimensions, materials, openings, isDollhouse, activePreset, generateFloorCanvas]);

  // --- 5. Lighting Setup (Photorealistic Ambient & Daylight Direction) ---
  useEffect(() => {
    const lightsGroup = lightsGroupRef.current;
    if (!lightsGroup) return;

    while (lightsGroup.children.length > 0) {
      lightsGroup.remove(lightsGroup.children[0]);
    }

    const { width: W, length: L, height: H } = dimensions;

    // Ambient light
    const amb = new THREE.AmbientLight(0xfff7ee, lighting.ambient_intensity);
    lightsGroup.add(amb);

    // Warm ceiling recessed spotlights (4-point architectural array)
    const spotPositions = [
      [-W * 0.25, H - 0.1, -L * 0.25],
      [W * 0.25, H - 0.1, -L * 0.25],
      [-W * 0.25, H - 0.1, L * 0.25],
      [W * 0.25, H - 0.1, L * 0.25]
    ];

    spotPositions.forEach(([sx, sy, sz]) => {
      const spot = new THREE.PointLight(0xffe8cf, 0.85, 8, 1.8);
      spot.position.set(sx, sy, sz);
      spot.castShadow = true;
      spot.shadow.bias = -0.001;
      lightsGroup.add(spot);

      // Visible brass fixture ring on ceiling
      const fixture = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.02, 16),
        new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.3 })
      );
      fixture.position.set(sx, sy, sz);
      lightsGroup.add(fixture);
    });

    // Exterior Daylight Sunbeam coming through North Window
    const sun = new THREE.DirectionalLight(0xfffaed, lighting.daylight_intensity);
    sun.position.set(W * 0.5, H * 1.8, -L * 1.2);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    lightsGroup.add(sun);
  }, [dimensions, lighting]);

  // --- 6. Render 3D Furniture Assets ---
  useEffect(() => {
    const furnitureGroup = furnitureGroupRef.current;
    if (!furnitureGroup) return;

    while (furnitureGroup.children.length > 0) {
      const obj = furnitureGroup.children[0];
      furnitureGroup.remove(obj);
    }

    furniture.forEach((item) => {
      const itemGroup = new THREE.Group();
      itemGroup.position.set(item.position[0], item.position[1], item.position[2]);
      itemGroup.rotation.set(item.rotation[0], item.rotation[1], item.rotation[2]);
      itemGroup.name = item.id;

      const isSelected = selectedFurnitureId === item.id;

      // 3D Procedural / GLTF Asset Construction for all 10 Categories
      const meshGroup = assetLoader.buildProceduralMesh(item);
      itemGroup.add(meshGroup);

      // Selection ring indicator
      if (isSelected) {
        const radius = Math.max(item.scale[0], item.scale[2]) * 0.58;
        const selectRing = new THREE.Mesh(
          new THREE.RingGeometry(radius, radius + 0.08, 32),
          new THREE.MeshBasicMaterial({ color: 0xd4af37, side: THREE.DoubleSide })
        );
        selectRing.rotation.x = Math.PI / 2;
        selectRing.position.y = 0.015;
        itemGroup.add(selectRing);
      }

      furnitureGroup.add(itemGroup);
    });
  }, [furniture, selectedFurnitureId]);

  // --- 7. Mouse & Touch Interaction (Orbit, Pan, First-Person) ---
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const onPointerDown = (e: MouseEvent) => {
      isPointerDown.current = true;
      pointerButton.current = e.button;
      prevPointer.current = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: MouseEvent) => {
      if (!isPointerDown.current) return;
      const dx = e.clientX - prevPointer.current.x;
      const dy = e.clientY - prevPointer.current.y;
      prevPointer.current = { x: e.clientX, y: e.clientY };

      if (isFirstPerson) {
        // Look around in first person
        fpYaw.current -= dx * 0.004;
        fpPitch.current = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, fpPitch.current - dy * 0.004));
      } else if (pointerButton.current === 0) {
        // Left click = Orbit
        orbitSpherical.current.theta -= dx * 0.008;
        orbitSpherical.current.phi = Math.max(0.1, Math.min(Math.PI / 2 - 0.05, orbitSpherical.current.phi - dy * 0.008));
        
        const x = orbitTarget.current.x + orbitSpherical.current.radius * Math.sin(orbitSpherical.current.phi) * Math.sin(orbitSpherical.current.theta);
        const y = orbitTarget.current.y + orbitSpherical.current.radius * Math.cos(orbitSpherical.current.phi);
        const z = orbitTarget.current.z + orbitSpherical.current.radius * Math.sin(orbitSpherical.current.phi) * Math.cos(orbitSpherical.current.theta);
        targetCamPos.current.set(x, y, z);
      } else if (pointerButton.current === 2) {
        // Right click = Pan
        orbitTarget.current.x -= dx * 0.008;
        orbitTarget.current.y += dy * 0.008;
        targetCamLook.current.copy(orbitTarget.current);
      }
    };

    const onPointerUp = (e: MouseEvent) => {
      isPointerDown.current = false;
      const dist = Math.hypot(e.clientX - pointerDownPos.current.x, e.clientY - pointerDownPos.current.y);
      if (dist < 6 && onSelectFurnitureRef.current && furnitureGroupRef.current && cameraRef.current && container) {
        const rect = container.getBoundingClientRect();
        const mouse = new THREE.Vector2(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1
        );
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(mouse, cameraRef.current);
        const intersects = raycaster.intersectObjects(furnitureGroupRef.current.children, true);
        if (intersects.length > 0) {
          let topObj: THREE.Object3D | null = intersects[0].object;
          while (topObj && topObj.parent && topObj.parent !== furnitureGroupRef.current) {
            topObj = topObj.parent;
          }
          if (topObj && topObj.name) {
            onSelectFurnitureRef.current(topObj.name);
            return;
          }
        }
        onSelectFurnitureRef.current(null);
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (!isFirstPerson) {
        orbitSpherical.current.radius = Math.max(2.5, Math.min(16.0, orbitSpherical.current.radius + e.deltaY * 0.008));
        const x = orbitTarget.current.x + orbitSpherical.current.radius * Math.sin(orbitSpherical.current.phi) * Math.sin(orbitSpherical.current.theta);
        const y = orbitTarget.current.y + orbitSpherical.current.radius * Math.cos(orbitSpherical.current.phi);
        const z = orbitTarget.current.z + orbitSpherical.current.radius * Math.sin(orbitSpherical.current.phi) * Math.cos(orbitSpherical.current.theta);
        targetCamPos.current.set(x, y, z);
      } else {
        // Walk forward/backward in first person
        const moveDir = new THREE.Vector3(
          Math.sin(fpYaw.current),
          0,
          -Math.cos(fpYaw.current)
        ).multiplyScalar(-e.deltaY * 0.003);
        fpPos.current.add(moveDir);
      }
    };

    // Keyboard First-Person Navigation (W, A, S, D)
    const onKeyDown = (e: KeyboardEvent) => {
      if (!isFirstPerson) return;
      const speed = 0.25;
      const forward = new THREE.Vector3(Math.sin(fpYaw.current), 0, -Math.cos(fpYaw.current));
      const right = new THREE.Vector3(Math.cos(fpYaw.current), 0, Math.sin(fpYaw.current));

      if (e.key === 'w' || e.key === 'ArrowUp') fpPos.current.addScaledVector(forward, speed);
      if (e.key === 's' || e.key === 'ArrowDown') fpPos.current.addScaledVector(forward, -speed);
      if (e.key === 'a' || e.key === 'ArrowLeft') fpPos.current.addScaledVector(right, -speed);
      if (e.key === 'd' || e.key === 'ArrowRight') fpPos.current.addScaledVector(right, speed);

      // Room bounds clamp
      const margin = 0.5;
      fpPos.current.x = Math.max(-dimensions.width / 2 + margin, Math.min(dimensions.width / 2 - margin, fpPos.current.x));
      fpPos.current.z = Math.max(-dimensions.length / 2 + margin, Math.min(dimensions.length / 2 - margin, fpPos.current.z));
    };

    container.addEventListener('mousedown', onPointerDown);
    window.addEventListener('mousemove', onPointerMove);
    window.addEventListener('mouseup', onPointerUp);
    container.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    container.oncontextmenu = (e) => e.preventDefault();

    return () => {
      container.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('mouseup', onPointerUp);
      container.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isFirstPerson, dimensions]);

  // --- 8. Screenshot Capture Method (High-Res Architectural Snapshot) ---
  const handleTakeSnapshot = (presetName: string) => {
    const renderer = rendererRef.current;
    const scene = sceneRef.current;
    const camera = cameraRef.current;
    if (!renderer || !scene || !camera) return;

    // Temporarily hide helpers for crystal clear architectural photo
    if (gridHelperRef.current) gridHelperRef.current.visible = false;
    renderer.render(scene, camera);

    const dataUrl = renderer.domElement.toDataURL('image/png', 1.0);
    if (gridHelperRef.current) gridHelperRef.current.visible = showGrid;

    if (onCaptureScreenshot) {
      onCaptureScreenshot(dataUrl, presetName);
    }
  };

  // --- 9. Drag & Drop 3D Asset Placement into Scene ---
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const rawData = e.dataTransfer.getData('application/json');
    if (!rawData) return;
    try {
      const catalogItem = JSON.parse(rawData);
      if (!mountRef.current || !cameraRef.current || !onAddFurnitureFromCatalog) return;
      const rect = mountRef.current.getBoundingClientRect();
      const mouse = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(mouse, cameraRef.current);

      const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const targetPoint = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(floorPlane, targetPoint)) {
        onAddFurnitureFromCatalog(catalogItem, [
          Math.round(targetPoint.x * 100) / 100,
          catalogItem.defaultScale ? catalogItem.defaultScale[1] / 2 : 0.4,
          Math.round(targetPoint.z * 100) / 100
        ]);
      } else {
        onAddFurnitureFromCatalog(catalogItem, [0, 0.4, 0]);
      }
    } catch (err) {
      console.error('Failed to parse dropped catalog furniture:', err);
    }
  };

  return (
    <div className={`relative flex flex-col rounded-3xl overflow-hidden glass-card border border-[#d4af37]/30 shadow-2xl ${className}`}>
      {/* 3D Canvas Mount with Raycast Drop Target */}
      <div
        ref={mountRef}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        className="w-full h-[580px] cursor-grab active:cursor-grabbing select-none relative"
      />

      {/* Clean Render Mode Banner */}
      {cleanRenderMode && (
        <div className="absolute top-4 left-4 z-20 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-md text-xs font-semibold text-[#f5d77c] border border-[#d4af37]/40 flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Clean Architectural Render Mode (UI Hidden)</span>
        </div>
      )}

      {/* Top Floating Controls Bar */}
      {!cleanRenderMode && (
        <div className="absolute top-4 right-4 z-20 flex flex-wrap items-center gap-2 p-2 rounded-2xl bg-black/70 backdrop-blur-md border border-[#d4af37]/30 shadow-xl">
          {/* First Person Walkthrough Toggle */}
          <button
            type="button"
            onClick={() => {
              setIsFirstPerson(!isFirstPerson);
              if (!isFirstPerson) {
                fpPos.current.set(0, 1.65, dimensions.length / 2 - 0.6);
                fpYaw.current = 0;
                fpPitch.current = 0;
              }
            }}
            title="First-Person Walkthrough (WASD / Arrows to walk)"
            className={`px-3 py-1.5 rounded-xl text-xs font-serif font-semibold transition-all flex items-center gap-1.5 ${
              isFirstPerson
                ? 'bg-[#800020] text-white shadow-md'
                : 'text-[#e2d4c0] hover:bg-white/10'
            }`}
          >
            <Compass className="w-3.5 h-3.5 text-[#d4af37]" />
            <span>{isFirstPerson ? 'Exit Walkthrough' : 'Walkthrough'}</span>
          </button>

          {/* Dollhouse View Toggle */}
          <button
            type="button"
            onClick={() => {
              if (onToggleDollhouse) onToggleDollhouse();
              applyCameraPreset(isDollhouse ? 'entrance' : 'dollhouse');
            }}
            title="Cutaway Dollhouse View (Removes Ceiling)"
            className={`px-3 py-1.5 rounded-xl text-xs font-serif font-semibold transition-all flex items-center gap-1.5 ${
              isDollhouse
                ? 'bg-[#800020] text-white shadow-md'
                : 'text-[#e2d4c0] hover:bg-white/10'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-[#d4af37]" />
            <span>Dollhouse</span>
          </button>

          {/* Grid Toggle */}
          <button
            type="button"
            onClick={() => {
              setShowGrid(!showGrid);
              if (gridHelperRef.current) gridHelperRef.current.visible = !showGrid;
            }}
            title="Toggle Metric Grid"
            className={`p-2 rounded-xl text-xs transition-colors ${
              showGrid ? 'bg-[#d4af37] text-[#140a0c]' : 'text-gray-300 hover:bg-white/10'
            }`}
          >
            <Grid className="w-4 h-4" />
          </button>

          {/* Auto Rotate Toggle */}
          <button
            type="button"
            onClick={() => setAutoRotate(!autoRotate)}
            title="Toggle 360° Slow Orbit"
            className={`p-2 rounded-xl text-xs transition-colors ${
              autoRotate ? 'bg-[#d4af37] text-[#140a0c]' : 'text-gray-300 hover:bg-white/10'
            }`}
          >
            <RotateCw className="w-4 h-4" />
          </button>

          {/* Snapshot Button */}
          <button
            type="button"
            onClick={() => handleTakeSnapshot(activePreset.replace('_', ' ').toUpperCase())}
            title="Capture Viewpoint Snapshot"
            className="px-3.5 py-1.5 rounded-xl text-xs font-serif font-semibold bg-[#800020] hover:bg-[#68001a] text-white shadow-md transition-all flex items-center gap-1.5"
          >
            <Camera className="w-3.5 h-3.5 text-[#f5d77c]" />
            <span>Capture View</span>
          </button>
        </div>
      )}

      {/* Bottom Camera Presets Strip */}
      <div className="p-3 bg-[#140a0c]/90 border-t border-[#d4af37]/25 flex flex-wrap items-center justify-between gap-3 text-xs">
        {/* Preset Buttons */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-serif font-semibold text-[#d4af37] text-xs uppercase tracking-wider mr-1">
            Camera Angles:
          </span>
          {[
            { id: 'entrance', label: 'Entrance' },
            { id: 'front_wall', label: 'Front Wall' },
            { id: 'right_wall', label: 'Right Wall' },
            { id: 'entrance_wall', label: 'Back Wall' },
            { id: 'left_wall', label: 'Left Wall' },
            { id: 'corner_front_left', label: 'Corner FL' },
            { id: 'corner_front_right', label: 'Corner FR' },
            { id: 'drone_top', label: 'Drone Top' },
            { id: 'dollhouse', label: 'Dollhouse' }
          ].map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyCameraPreset(p.id as CameraPresetType)}
              className={`px-2.5 py-1 rounded-lg text-[11.5px] font-medium transition-all ${
                activePreset === p.id
                  ? 'bg-[#d4af37] text-[#140a0c] font-bold shadow-sm'
                  : 'bg-white/5 hover:bg-white/15 text-[#e2d4c0]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Clean Mode & Fullscreen Controls */}
        <div className="flex items-center gap-3 text-[#a89886]">
          <label className="flex items-center gap-1.5 cursor-pointer text-[11.5px] hover:text-white">
            <input
              type="checkbox"
              checked={cleanRenderMode}
              onChange={(e) => setCleanRenderMode(e.target.checked)}
              className="rounded accent-[#d4af37]"
            />
            <span>Clean Render Mode</span>
          </label>
          <span className="text-gray-600">|</span>
          <span className="text-[11px] font-sans">
            {dimensions.width}m × {dimensions.length}m × {dimensions.height}m &bull; 60 FPS WebGL
          </span>
        </div>
      </div>
    </div>
  );
};
