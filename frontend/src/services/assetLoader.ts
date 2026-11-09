import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { FurnitureItem } from '../types/room';
import { pbrMaterialFactory, PBR_MATERIALS_CATALOG } from './pbrMaterialLibrary';

class AssetLoaderService {
  private loader = new GLTFLoader();
  private modelCache = new Map<string, THREE.Group>();
  private loadingPromises = new Map<string, Promise<THREE.Group>>();

  /**
   * Load or build a 3D furniture mesh group matching the item's specifications.
   */
  public async loadFurnitureMesh(item: FurnitureItem): Promise<THREE.Group> {
    const itemGroup = new THREE.Group();
    itemGroup.name = item.id;

    // If an external GLB model URL is supplied, load with caching
    if (item.material && item.material.startsWith('http') && item.material.endsWith('.glb')) {
      try {
        const glbGroup = await this.loadGLB(item.material);
        const cloned = glbGroup.clone(true);
        this.normalizeModelBounds(cloned, item.scale);
        itemGroup.add(cloned);
        return itemGroup;
      } catch (err) {
        console.warn(`GLTF failed for ${item.name}, falling back to procedural PBR mesh:`, err);
      }
    }

    // High-Fidelity Procedural 3D Geometry
    const proceduralMesh = this.buildProceduralMesh(item);
    itemGroup.add(proceduralMesh);
    return itemGroup;
  }

  /**
   * Load and cache GLB models with async deduplication
   */
  public loadGLB(url: string): Promise<THREE.Group> {
    if (this.modelCache.has(url)) {
      return Promise.resolve(this.modelCache.get(url)!);
    }
    if (this.loadingPromises.has(url)) {
      return this.loadingPromises.get(url)!;
    }

    const loadPromise = new Promise<THREE.Group>((resolve, reject) => {
      this.loader.load(
        url,
        (gltf) => {
          const group = gltf.scene;
          group.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              child.castShadow = true;
              child.receiveShadow = true;
            }
          });
          this.modelCache.set(url, group);
          this.loadingPromises.delete(url);
          resolve(group);
        },
        undefined,
        (error) => {
          this.loadingPromises.delete(url);
          reject(error);
        }
      );
    });

    this.loadingPromises.set(url, loadPromise);
    return loadPromise;
  }

  /**
   * Normalizes any raw GLB to target bounding dimensions [width, height, depth]
   */
  public normalizeModelBounds(model: THREE.Group, targetScale: [number, number, number]) {
    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    box.getSize(size);

    if (size.x > 0 && size.y > 0 && size.z > 0) {
      model.scale.set(
        targetScale[0] / size.x,
        targetScale[1] / size.y,
        targetScale[2] / size.z
      );
    }

    // Re-center pivot at ground center
    const recomputedBox = new THREE.Box3().setFromObject(model);
    model.position.y = -recomputedBox.min.y;
  }

  /**
   * Builds high-fidelity procedural PBR furniture for all 10 categories
   */
  public buildProceduralMesh(item: FurnitureItem): THREE.Group {
    const group = new THREE.Group();
    const [w, h, d] = item.scale;
    const colorHex = item.color || '#EFEBE2';
    const colorInt = parseInt(colorHex.replace('#', '0x')) || 0xdddddd;

    const mainMat = new THREE.MeshStandardMaterial({
      color: colorInt,
      roughness: 0.65,
      metalness: 0.05
    });

    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x523420,
      roughness: 0.45,
      metalness: 0.02
    });

    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      metalness: 0.85,
      roughness: 0.28
    });

    const darkSteelMat = new THREE.MeshStandardMaterial({
      color: 0x222224,
      metalness: 0.8,
      roughness: 0.4
    });

    // 1. SOFAS & SECTIONALS
    if (item.type === 'sofa' || item.type === 'sectional_sofa') {
      const isL = item.type === 'sectional_sofa';
      // Base Plinth
      const baseH = h * 0.25;
      const base = new THREE.Mesh(new THREE.BoxGeometry(w, baseH, d), mainMat);
      base.position.y = baseH / 2;
      base.castShadow = true;
      group.add(base);

      // Cushions
      const cushionH = h * 0.22;
      const cushionW = w * (isL ? 0.32 : 0.48);
      const cushionD = d * 0.85;
      const c1 = new THREE.Mesh(new THREE.BoxGeometry(cushionW, cushionH, cushionD), mainMat);
      c1.position.set(-w * 0.25, baseH + cushionH / 2, 0.05);
      c1.castShadow = true;
      group.add(c1);

      const c2 = new THREE.Mesh(new THREE.BoxGeometry(cushionW, cushionH, cushionD), mainMat);
      c2.position.set(w * 0.25, baseH + cushionH / 2, 0.05);
      c2.castShadow = true;
      group.add(c2);

      // Backrest
      const backH = h * 0.55;
      const back = new THREE.Mesh(new THREE.BoxGeometry(w, backH, 0.25), mainMat);
      back.position.set(0, baseH + backH / 2, -d / 2 + 0.125);
      back.castShadow = true;
      group.add(back);

      // Armrests
      const armH = h * 0.5;
      const armL = new THREE.Mesh(new THREE.BoxGeometry(0.2, armH, d), mainMat);
      armL.position.set(-w / 2 + 0.1, armH / 2, 0);
      group.add(armL);
      const armR = new THREE.Mesh(new THREE.BoxGeometry(0.2, armH, d), mainMat);
      armR.position.set(w / 2 - 0.1, armH / 2, 0);
      group.add(armR);

      // Sectional Return L-shape
      if (isL) {
        const returnL = new THREE.Mesh(new THREE.BoxGeometry(w * 0.35, baseH + cushionH, d * 0.6), mainMat);
        returnL.position.set(w * 0.32, (baseH + cushionH) / 2, d * 0.4);
        returnL.castShadow = true;
        group.add(returnL);
      }
    }

    // 2. BEDS
    else if (item.type.includes('bed')) {
      // Headboard
      const headH = h;
      const head = new THREE.Mesh(new THREE.BoxGeometry(w, headH, 0.18), mainMat);
      head.position.set(0, headH / 2, -d / 2 + 0.09);
      head.castShadow = true;
      group.add(head);

      // Platform Base
      const platH = 0.32;
      const platform = new THREE.Mesh(new THREE.BoxGeometry(w, platH, d - 0.18), woodMat);
      platform.position.set(0, platH / 2, 0.09);
      platform.castShadow = true;
      group.add(platform);

      // Mattress
      const mattH = 0.28;
      const mattMat = new THREE.MeshStandardMaterial({ color: 0xfcfbf9, roughness: 0.9 });
      const mattress = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, mattH, d - 0.3), mattMat);
      mattress.position.set(0, platH + mattH / 2, 0.1);
      mattress.castShadow = true;
      group.add(mattress);

      // Folded Duvet
      const duvet = new THREE.Mesh(new THREE.BoxGeometry(w - 0.08, 0.08, (d - 0.3) * 0.65), mainMat);
      duvet.position.set(0, platH + mattH + 0.04, 0.3);
      group.add(duvet);

      // Dual Pillows
      const pillowGeo = new THREE.BoxGeometry((w - 0.4) / 2, 0.15, 0.45);
      const pillowL = new THREE.Mesh(pillowGeo, mattMat);
      pillowL.position.set(-w * 0.25, platH + mattH + 0.08, -d / 2 + 0.48);
      pillowL.rotation.x = 0.15;
      group.add(pillowL);
      const pillowR = new THREE.Mesh(pillowGeo, mattMat);
      pillowR.position.set(w * 0.25, platH + mattH + 0.08, -d / 2 + 0.48);
      pillowR.rotation.x = 0.15;
      group.add(pillowR);
    }

    // 3. WARDROBES
    else if (item.type.includes('wardrobe')) {
      const carcass = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), woodMat);
      carcass.position.set(0, h / 2, 0);
      carcass.castShadow = true;
      group.add(carcass);

      // Tambour fluted door detail
      const doorMat = new THREE.MeshStandardMaterial({ color: colorInt, roughness: 0.5 });
      const doorW = (w - 0.08) / 4;
      for (let i = 0; i < 4; i++) {
        const door = new THREE.Mesh(new THREE.BoxGeometry(doorW - 0.02, h - 0.1, 0.04), doorMat);
        door.position.set(-w / 2 + 0.04 + (i + 0.5) * doorW, h / 2, d / 2 + 0.02);
        group.add(door);

        // Brass handles
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 16), brassMat);
        handle.position.set(-w / 2 + 0.04 + (i + 0.5) * doorW + (i % 2 === 0 ? 0.15 : -0.15), h / 2, d / 2 + 0.05);
        group.add(handle);
      }
    }

    // 4. COFFEE TABLES & 5. DINING TABLES
    else if (item.type.includes('table')) {
      const isDining = h > 0.65;
      // Tabletop
      const topH = 0.05;
      const topGeo = new THREE.CylinderGeometry(w / 2, w / 2, topH, 32);
      const top = new THREE.Mesh(topGeo, woodMat);
      top.position.set(0, h - topH / 2, 0);
      top.castShadow = true;
      group.add(top);

      // Legs
      const legGeo = new THREE.CylinderGeometry(0.03, 0.02, h - topH, 16);
      const legPositions = [
        [-w * 0.3, (h - topH) / 2, -d * 0.3],
        [w * 0.3, (h - topH) / 2, -d * 0.3],
        [-w * 0.3, (h - topH) / 2, d * 0.3],
        [w * 0.3, (h - topH) / 2, d * 0.3]
      ];
      legPositions.forEach(([lx, ly, lz]) => {
        const leg = new THREE.Mesh(legGeo, darkSteelMat);
        leg.position.set(lx, ly, lz);
        leg.castShadow = true;
        group.add(leg);
      });
    }

    // 6. CHAIRS & LOUNGES
    else if (item.type.includes('chair') || item.type.includes('armchair')) {
      // Seat cushion
      const seat = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.45, w * 0.42, 0.18, 32), mainMat);
      seat.position.set(0, 0.42, 0);
      seat.castShadow = true;
      group.add(seat);

      // Curved Tub Backrest
      const backGeo = new THREE.CylinderGeometry(w * 0.46, w * 0.46, h - 0.4, 32, 1, true, 0, Math.PI);
      const back = new THREE.Mesh(backGeo, mainMat);
      back.position.set(0, 0.42 + (h - 0.4) / 2, 0);
      back.rotation.y = Math.PI / 2;
      group.add(back);

      // Swivel Base
      const swivel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.06, 32), brassMat);
      swivel.position.set(0, 0.03, 0);
      group.add(swivel);
    }

    // 7. TV UNITS & MEDIA
    else if (item.type.includes('tv') || item.type.includes('media')) {
      const consoleH = Math.min(0.6, h);
      const credenza = new THREE.Mesh(new THREE.BoxGeometry(w, consoleH, d), woodMat);
      credenza.position.set(0, consoleH / 2, 0);
      credenza.castShadow = true;
      group.add(credenza);

      // OLED TV Screen mounted above
      const tvW = Math.min(2.1, w * 0.85);
      const tvH = tvW * 0.56;
      const screen = new THREE.Mesh(new THREE.BoxGeometry(tvW, tvH, 0.03), darkSteelMat);
      screen.position.set(0, consoleH + 0.4 + tvH / 2, 0);
      screen.castShadow = true;
      group.add(screen);

      // Ambient TV backlight
      const tvGlow = new THREE.PointLight(0xffeedd, 0.8, 3);
      tvGlow.position.set(0, consoleH + 0.4 + tvH / 2, -0.06);
      group.add(tvGlow);
    }

    // 8. KITCHEN CABINETS
    else if (item.type.includes('cabinet') || item.type.includes('kitchen')) {
      const cabinet = new THREE.Mesh(new THREE.BoxGeometry(w, h - 0.06, d), woodMat);
      cabinet.position.set(0, (h - 0.06) / 2, 0);
      cabinet.castShadow = true;
      group.add(cabinet);

      // Waterfall Quartz Countertop
      const quartzMat = new THREE.MeshStandardMaterial({ color: 0xf5f3ed, roughness: 0.2 });
      const counter = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.06, d + 0.04), quartzMat);
      counter.position.set(0, h - 0.03, 0);
      group.add(counter);
    }

    // 9. DECORATIVE LIGHTING
    else if (item.type.includes('lamp') || item.type.includes('lighting')) {
      // Marble base
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 32), new THREE.MeshStandardMaterial({ color: 0xf5f5f5, roughness: 0.3 }));
      base.position.set(0, 0.04, 0);
      base.castShadow = true;
      group.add(base);

      // Arc Stem
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, h * 0.8, 16), brassMat);
      stem.position.set(0, h * 0.4, 0);
      group.add(stem);

      // Bell Shade
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.25, 32), brassMat);
      shade.position.set(0, h - 0.12, d * 0.3);
      shade.rotation.x = Math.PI;
      group.add(shade);

      // Warm Ambient Light
      const bulb = new THREE.PointLight(0xffdfa8, 1.2, 5, 1.8);
      bulb.position.set(0, h - 0.16, d * 0.3);
      bulb.castShadow = true;
      group.add(bulb);
    }

    // 10. INDOOR PLANTS
    else if (item.type.includes('plant')) {
      const potH = h * 0.35;
      const pot = new THREE.Mesh(
        new THREE.CylinderGeometry(w * 0.4, w * 0.32, potH, 32),
        new THREE.MeshStandardMaterial({ color: 0xf4eee4, roughness: 0.35 })
      );
      pot.position.set(0, potH / 2, 0);
      pot.castShadow = true;
      group.add(pot);

      // Foliage stems and leaves
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x225522, roughness: 0.35 });
      const leafCount = 9;
      for (let i = 0; i < leafCount; i++) {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(w * 0.32, 8, 8), leafMat);
        leaf.scale.set(1.4, 0.08, 0.8);
        const angle = (i / leafCount) * Math.PI * 2;
        const rad = w * 0.22;
        leaf.position.set(Math.cos(angle) * rad, potH + (i * (h - potH)) / leafCount, Math.sin(angle) * rad);
        leaf.rotation.set(0.35, angle, 0.15);
        leaf.castShadow = true;
        group.add(leaf);
      }
    }

    // Fallback for custom objects
    else {
      const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mainMat);
      box.position.set(0, h / 2, 0);
      box.castShadow = true;
      group.add(box);
    }

    return group;
  }
}

export const assetLoader = new AssetLoaderService();

