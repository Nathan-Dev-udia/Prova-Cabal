import * as THREE from 'three';
import { useGameStore } from '../store/useGameStore';
import { Player } from './Player';
import type { AABB } from './types';

interface BuildingSpec {
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  color: number;
  doorSide: 'south' | 'north';
}

const CAMERA_OFFSET = new THREE.Vector3(0, 26, 18);
const CAMERA_FOLLOW_SPEED = 7;
const FPS_SAMPLE_INTERVAL_MS = 500;

/** Core Three.js engine managing the 60 FPS loop, street prototype, camera, and FPS telemetry. */
export class Engine {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly player: Player;
  private readonly obstacles: AABB[] = [];
  private readonly worldBounds: AABB = {
    minX: -36,
    maxX: 36,
    minZ: -16,
    maxZ: 16,
  };

  private animationFrameId: number | null = null;
  private lastTimeMs = 0;
  private fpsAccumulatedTimeMs = 0;
  private fpsFrameCount = 0;
  private disposed = false;

  constructor(container: HTMLElement) {
    this.container = container;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1b2230);
    this.scene.fog = new THREE.Fog(0x1b2230, 50, 100);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 150);
    this.camera.position.copy(CAMERA_OFFSET);
    this.camera.lookAt(0, 0, 0);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    this.setupLighting();
    this.buildStreetScene();

    this.player = new Player();
    this.player.mesh.position.set(0, 0, 2.5);
    this.scene.add(this.player.mesh);

    this.camera.position.copy(this.player.mesh.position).add(CAMERA_OFFSET);
    this.camera.lookAt(this.player.mesh.position);

    useGameStore.getState().setSceneName('Rua Principal');
    window.addEventListener('resize', this.handleResize);

    this.lastTimeMs = performance.now();
    this.animationFrameId = requestAnimationFrame(this.loop);
  }

  private setupLighting(): void {
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x334155, 0.9);
    this.scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfff7ed, 1.35);
    dirLight.position.set(16, 28, 18);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(2048, 2048);
    dirLight.shadow.camera.near = 5;
    dirLight.shadow.camera.far = 85;
    dirLight.shadow.camera.left = -42;
    dirLight.shadow.camera.right = 42;
    dirLight.shadow.camera.top = 24;
    dirLight.shadow.camera.bottom = -24;
    this.scene.add(dirLight);
  }

  private buildStreetScene(): void {
    // Base ground / asphalt road along X-axis
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(76, 36),
      new THREE.MeshStandardMaterial({ color: 0x2a313d, roughness: 0.92 })
    );
    road.rotation.x = -Math.PI / 2;
    road.receiveShadow = true;
    this.scene.add(road);

    // Dashed center lane stripes
    const stripeMat = new THREE.MeshStandardMaterial({
      color: 0xeab308,
      roughness: 0.8,
    });
    const stripeGeo = new THREE.PlaneGeometry(2.6, 0.22);
    for (let x = -32; x <= 32; x += 5.5) {
      const stripe = new THREE.Mesh(stripeGeo, stripeMat);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(x, 0.01, 0);
      this.scene.add(stripe);
    }

    // North and South sidewalks
    const sidewalkMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.88,
    });
    const sidewalkGeo = new THREE.BoxGeometry(74, 0.16, 12);

    const northSidewalk = new THREE.Mesh(sidewalkGeo, sidewalkMat);
    northSidewalk.position.set(0, 0.08, -10.5);
    northSidewalk.receiveShadow = true;
    this.scene.add(northSidewalk);

    const southSidewalk = new THREE.Mesh(sidewalkGeo, sidewalkMat);
    southSidewalk.position.set(0, 0.08, 10.5);
    southSidewalk.receiveShadow = true;
    this.scene.add(southSidewalk);

    // Prototype buildings flanking the street
    const buildings: BuildingSpec[] = [
      { x: -24, z: -11.5, width: 10, depth: 7, height: 5.5, color: 0x475569, doorSide: 'south' },
      { x: -9, z: -11.5, width: 12, depth: 7, height: 7.0, color: 0x57534e, doorSide: 'south' },
      { x: 7, z: -11.5, width: 11, depth: 7, height: 6.0, color: 0x3f4e63, doorSide: 'south' },
      { x: 23, z: -11.5, width: 12, depth: 7, height: 8.2, color: 0x52525b, doorSide: 'south' },
      { x: -21, z: 11.5, width: 11, depth: 7, height: 6.4, color: 0x4b5563, doorSide: 'north' },
      { x: -3, z: 11.5, width: 13, depth: 7, height: 5.2, color: 0x6b5b53, doorSide: 'north' },
      { x: 16, z: 11.5, width: 12, depth: 7, height: 7.4, color: 0x3b4d5e, doorSide: 'north' },
    ];

    const doorMat = new THREE.MeshStandardMaterial({
      color: 0x78350f,
      roughness: 0.7,
    });

    for (const b of buildings) {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(b.width, b.height, b.depth),
        new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.85 })
      );
      mesh.position.set(b.x, b.height / 2 + 0.16, b.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.scene.add(mesh);

      // Door marker facing the street
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.3, 0.15), doorMat);
      const doorZ = b.doorSide === 'south' ? b.z + b.depth / 2 + 0.05 : b.z - b.depth / 2 - 0.05;
      door.position.set(b.x, 1.31, doorZ);
      this.scene.add(door);

      this.obstacles.push({
        minX: b.x - b.width / 2,
        maxX: b.x + b.width / 2,
        minZ: b.z - b.depth / 2,
        maxZ: b.z + b.depth / 2,
      });
    }
  }

  private loop = (nowMs: number): void => {
    if (this.disposed) return;

    const rawDeltaMs = nowMs - this.lastTimeMs;
    this.lastTimeMs = nowMs;
    const deltaTime = Math.min(rawDeltaMs / 1000, 0.05);

    this.player.update(deltaTime, this.obstacles, this.worldBounds);

    // Smooth top-down camera follow
    const desiredCameraPos = new THREE.Vector3(
      this.player.mesh.position.x + CAMERA_OFFSET.x,
      CAMERA_OFFSET.y,
      this.player.mesh.position.z + CAMERA_OFFSET.z
    );
    this.camera.position.lerp(
      desiredCameraPos,
      Math.min(1, CAMERA_FOLLOW_SPEED * deltaTime)
    );
    this.camera.lookAt(
      this.player.mesh.position.x,
      0.8,
      this.player.mesh.position.z
    );

    this.renderer.render(this.scene, this.camera);

    // Update FPS in Zustand only every 500ms to avoid 60 FPS React re-renders
    this.fpsAccumulatedTimeMs += rawDeltaMs;
    this.fpsFrameCount += 1;
    if (this.fpsAccumulatedTimeMs >= FPS_SAMPLE_INTERVAL_MS) {
      const fps = Math.round((this.fpsFrameCount * 1000) / this.fpsAccumulatedTimeMs);
      useGameStore.getState().setFps(fps);
      this.fpsAccumulatedTimeMs = 0;
      this.fpsFrameCount = 0;
    }

    this.animationFrameId = requestAnimationFrame(this.loop);
  };

  private handleResize = (): void => {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  public dispose(): void {
    this.disposed = true;
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    window.removeEventListener('resize', this.handleResize);
    this.player.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
