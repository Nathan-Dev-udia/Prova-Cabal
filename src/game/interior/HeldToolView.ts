import * as THREE from 'three';
import type { EquippedTool } from '../../store/useGameStore';
import { disposeObjectTree } from '../modes/GameMode';

const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);
const smoothstep = (t: number): number => t * t * (3 - 2 * t);

const CAMERA_REST_POS = new THREE.Vector3(0.22, -0.2, -0.38);
const CAMERA_AIM_POS = new THREE.Vector3(0.0, -0.01, -0.13);
const CAMERA_REST_ROT = new THREE.Euler(0.08, 0.24, -0.06, 'YXZ');
const CAMERA_AIM_ROT = new THREE.Euler(0, 0, 0, 'YXZ');

const FLASHLIGHT_REST_POS = new THREE.Vector3(0.24, -0.22, -0.38);
const FLASHLIGHT_REST_ROT = new THREE.Euler(0.05, 0.14, 0, 'YXZ');

const BLACKLIGHT_REST_POS = new THREE.Vector3(0.24, -0.22, -0.38);
const BLACKLIGHT_REST_ROT = new THREE.Euler(0.06, 0.14, 0, 'YXZ');

function buildFlashlightMesh(): { group: THREE.Group; lensMat: THREE.MeshBasicMaterial } {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshLambertMaterial({ color: '#26292e' });
  const gripMat = new THREE.MeshLambertMaterial({ color: '#17191c' });
  const rimMat = new THREE.MeshLambertMaterial({ color: '#525866' });
  const switchMat = new THREE.MeshLambertMaterial({ color: '#b91c1c' });
  const lensMat = new THREE.MeshBasicMaterial({ color: '#fff6cc' });

  // Main barrel (cylinder axis along Z)
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.024, 0.2, 8), bodyMat);
  barrel.rotation.x = Math.PI / 2;
  group.add(barrel);

  // Grip bands
  for (const z of [0.02, 0.05, 0.08]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0285, 0.0285, 0.012, 8), gripMat);
    band.rotation.x = Math.PI / 2;
    band.position.z = z;
    group.add(band);
  }

  // Tail cap
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.022, 0.022, 8), rimMat);
  tail.rotation.x = Math.PI / 2;
  tail.position.z = 0.105;
  group.add(tail);

  // Flared reflector head pointing toward -Z
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.027, 0.062, 8), bodyMat);
  head.rotation.x = Math.PI / 2;
  head.position.z = -0.125;
  group.add(head);

  const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.044, 0.014, 8), rimMat);
  bezel.rotation.x = Math.PI / 2;
  bezel.position.z = -0.158;
  group.add(bezel);

  // Glowing warm lens
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.04, 8), lensMat);
  lens.rotation.y = Math.PI;
  lens.position.z = -0.166;
  group.add(lens);

  // Small red switch on top
  const toggle = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.01, 0.028), switchMat);
  toggle.position.set(0, 0.029, -0.05);
  group.add(toggle);

  return { group, lensMat };
}

function buildCameraMesh(): THREE.Group {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshLambertMaterial({ color: '#1b1d20' });
  const silverMat = new THREE.MeshLambertMaterial({ color: '#b4bac4' });
  const ringMat = new THREE.MeshLambertMaterial({ color: '#d1d5db' });
  const glassMat = new THREE.MeshLambertMaterial({ color: '#0f172a' });
  const flashMat = new THREE.MeshBasicMaterial({ color: '#e2e8f0' });
  const ledMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });

  // Matte black body
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.078, 0.056), bodyMat);
  group.add(body);

  // Silver top plate
  const topPlate = new THREE.Mesh(new THREE.BoxGeometry(0.147, 0.022, 0.058), silverMat);
  topPlate.position.y = 0.044;
  group.add(topPlate);

  // Pentaprism viewfinder hump
  const prism = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.032, 0.046), silverMat);
  prism.position.set(0, 0.068, -0.004);
  group.add(prism);

  // Eyepiece on back (+Z)
  const eyepiece = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.022, 0.012), bodyMat);
  eyepiece.position.set(0, 0.044, 0.032);
  group.add(eyepiece);

  // Tiny red indicator dot on back (+Z)
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.008, 0.005), ledMat);
  led.position.set(0.05, 0.022, 0.029);
  group.add(led);

  // Protruding lens barrel pointing toward -Z
  const lensOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.036, 0.058, 10), bodyMat);
  lensOuter.rotation.x = Math.PI / 2;
  lensOuter.position.set(0, -0.004, -0.052);
  group.add(lensOuter);

  const lensRing = new THREE.Mesh(new THREE.CylinderGeometry(0.0355, 0.0355, 0.012, 10), ringMat);
  lensRing.rotation.x = Math.PI / 2;
  lensRing.position.set(0, -0.004, -0.066);
  group.add(lensRing);

  const lensGlass = new THREE.Mesh(new THREE.CircleGeometry(0.026, 10), glassMat);
  lensGlass.rotation.y = Math.PI;
  lensGlass.position.set(0, -0.004, -0.082);
  group.add(lensGlass);

  // Silver shutter button on top-right
  const shutter = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.014, 8), ringMat);
  shutter.position.set(0.05, 0.06, -0.004);
  group.add(shutter);

  // Front flash window (-Z)
  const flash = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.014, 0.008), flashMat);
  flash.position.set(-0.048, 0.044, -0.03);
  group.add(flash);

  return group;
}

function buildBlacklightMesh(): { group: THREE.Group; lensMat: THREE.MeshBasicMaterial } {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshLambertMaterial({ color: '#1e1b2e' });
  const accentMat = new THREE.MeshLambertMaterial({ color: '#6d28d9' });
  const headMat = new THREE.MeshLambertMaterial({ color: '#27233a' });
  const lensMat = new THREE.MeshBasicMaterial({ color: '#a855f7' });

  // UV torch barrel
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.024, 0.21, 8), bodyMat);
  barrel.rotation.x = Math.PI / 2;
  group.add(barrel);

  // Purple accent band
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.018, 8), accentMat);
  band.rotation.x = Math.PI / 2;
  band.position.z = -0.065;
  group.add(band);

  // Wide UV head pointing toward -Z
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.029, 0.055, 8), headMat);
  head.rotation.x = Math.PI / 2;
  head.position.z = -0.125;
  group.add(head);

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.05, 0.012, 8), accentMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.z = -0.155;
  group.add(rim);

  // Glowing violet emitter lens
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.046, 8), lensMat);
  lens.rotation.y = Math.PI;
  lens.position.z = -0.162;
  group.add(lens);

  return { group, lensMat };
}

/**
 * Renderiza o item equipado na mão em primeira pessoa numa cena overlay própria,
 * evitando atravessar paredes e mantendo boa leitura em ambientes escuros.
 */
export class HeldToolView {
  private readonly overlayScene = new THREE.Scene();
  private readonly rig = new THREE.Group();
  private readonly toolHolder = new THREE.Group();
  private readonly meshes: Record<Exclude<EquippedTool, 'none'>, THREE.Group>;
  private readonly flashlightLensMat: THREE.MeshBasicMaterial;
  private readonly blacklightLensMat: THREE.MeshBasicMaterial;

  private activeTool: EquippedTool = 'none';
  private equipProgress = 1;
  private aimProgress = 0;

  constructor() {
    const hemi = new THREE.HemisphereLight('#dfe6f2', '#4a4038', 1.4);
    const keyLight = new THREE.DirectionalLight('#fff4e0', 1.7);
    keyLight.position.set(1, 2, 2);

    this.rig.add(keyLight, keyLight.target, this.toolHolder);
    this.overlayScene.add(hemi, this.rig);

    const flashlight = buildFlashlightMesh();
    const blacklight = buildBlacklightMesh();
    this.flashlightLensMat = flashlight.lensMat;
    this.blacklightLensMat = blacklight.lensMat;

    this.meshes = {
      flashlight: flashlight.group,
      camera: buildCameraMesh(),
      blacklight: blacklight.group,
    };

    for (const mesh of Object.values(this.meshes)) {
      mesh.visible = false;
      this.toolHolder.add(mesh);
    }
  }

  public get aimBlend(): number {
    return smoothstep(this.aimProgress);
  }

  public get isViewfinderReady(): boolean {
    return this.activeTool === 'camera' && this.aimProgress >= 0.88;
  }

  public get overlay(): THREE.Scene | null {
    if (this.activeTool === 'none' || this.isViewfinderReady) return null;
    return this.overlayScene;
  }

  public update(
    camera: THREE.PerspectiveCamera,
    tool: EquippedTool,
    aiming: boolean,
    lightOn: boolean,
    bobTime: number,
    deltaTime: number
  ): void {
    this.flashlightLensMat.color.set(lightOn ? '#fff6cc' : '#3a3c42');
    this.blacklightLensMat.color.set(lightOn ? '#a855f7' : '#2d2340');
    if (tool !== this.activeTool) {
      this.activeTool = tool;
      this.equipProgress = 0;
      if (tool !== 'camera') this.aimProgress = 0;
    }

    this.equipProgress = Math.min(1, this.equipProgress + deltaTime * 5.5);

    if (this.activeTool === 'camera' && aiming) {
      this.aimProgress = Math.min(1, this.aimProgress + deltaTime * 5.2);
    } else {
      this.aimProgress = Math.max(0, this.aimProgress - deltaTime * 6.0);
    }

    // Sync rig to active camera
    this.rig.position.copy(camera.position);
    this.rig.quaternion.copy(camera.quaternion);

    const equipOffsetY = (1 - easeOutCubic(this.equipProgress)) * 0.22;
    const blend = this.aimBlend;
    const bobScale = bobTime > 0 ? 1 - blend : 0;
    const bobX = Math.cos(bobTime * 0.5) * 0.006 * bobScale;
    const bobY = Math.abs(Math.sin(bobTime)) * 0.008 * bobScale;

    this.meshes.flashlight.visible = this.activeTool === 'flashlight';
    this.meshes.camera.visible = this.activeTool === 'camera' && !this.isViewfinderReady;
    this.meshes.blacklight.visible = this.activeTool === 'blacklight';

    if (this.activeTool === 'camera') {
      this.toolHolder.position.lerpVectors(CAMERA_REST_POS, CAMERA_AIM_POS, blend);
      this.toolHolder.position.x += bobX;
      this.toolHolder.position.y += bobY - equipOffsetY * (1 - blend);
      this.toolHolder.rotation.set(
        THREE.MathUtils.lerp(CAMERA_REST_ROT.x, CAMERA_AIM_ROT.x, blend),
        THREE.MathUtils.lerp(CAMERA_REST_ROT.y, CAMERA_AIM_ROT.y, blend),
        THREE.MathUtils.lerp(CAMERA_REST_ROT.z, CAMERA_AIM_ROT.z, blend),
        'YXZ'
      );
    } else if (this.activeTool === 'flashlight') {
      this.toolHolder.position.set(
        FLASHLIGHT_REST_POS.x + bobX,
        FLASHLIGHT_REST_POS.y + bobY - equipOffsetY,
        FLASHLIGHT_REST_POS.z
      );
      this.toolHolder.rotation.copy(FLASHLIGHT_REST_ROT);
    } else if (this.activeTool === 'blacklight') {
      this.toolHolder.position.set(
        BLACKLIGHT_REST_POS.x + bobX,
        BLACKLIGHT_REST_POS.y + bobY - equipOffsetY,
        BLACKLIGHT_REST_POS.z
      );
      this.toolHolder.rotation.copy(BLACKLIGHT_REST_ROT);
    }
  }

  public dispose(): void {
    disposeObjectTree(this.overlayScene);
  }
}
