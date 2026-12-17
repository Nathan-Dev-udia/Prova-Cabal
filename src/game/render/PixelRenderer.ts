import * as THREE from 'three';

/** Alturas internas de render testadas no protótipo de arte (tecla V alterna). */
export const RENDER_HEIGHTS = [270, 360, 480] as const;

const COLOR_LEVELS = 14;

const POST_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

// Converte para sRGB, aplica um leve grade noir (sombras azuladas) e, se ligado,
// dithering ordenado Bayer 4x4 com quantização por canal (preserva cores de destaque).
const POST_FRAGMENT = /* glsl */ `
uniform sampler2D tDiffuse;
uniform float uDither;
uniform float uLevels;
uniform float uBrightness;
varying vec2 vUv;

float bayer2(vec2 a) { a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }

vec3 toSRGB(vec3 c) {
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

void main() {
  vec3 col = toSRGB(clamp(texture2D(tDiffuse, vUv).rgb, 0.0, 1.0));
  float luma = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(col * vec3(0.9, 0.96, 1.1), col, smoothstep(0.12, 0.55, luma));
  col = clamp(col * uBrightness, 0.0, 1.0);
  if (uDither > 0.5) {
    float b = bayer4(gl_FragCoord.xy) - 0.5;
    col = floor((col + b / uLevels) * uLevels + 0.5) / uLevels;
  }
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

/**
 * Pipeline de render único do jogo ("hi-bit 3D"): desenha a cena em baixa resolução
 * num render target, aplica grade + dithering e mostra ampliado com pixel nítido.
 * Rua e interiores usam o mesmo pipeline, então ajustes de estilo valem para os dois.
 */
export class PixelRenderer {
  public readonly renderer: THREE.WebGLRenderer;
  private readonly renderTarget: THREE.WebGLRenderTarget;
  private readonly postScene = new THREE.Scene();
  private readonly postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly postMaterial: THREE.ShaderMaterial;

  private resolutionIndex = 1;
  private ditherOn = true;
  private viewWidth = 1280;
  private viewHeight = 720;

  constructor(container: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(1);
    this.renderer.shadowMap.enabled = true;
    // Sombra dura e serrilhada combina com o render pixelado
    this.renderer.shadowMap.type = THREE.BasicShadowMap;

    const el = this.renderer.domElement;
    el.style.display = 'block';
    el.style.width = '100%';
    el.style.height = '100%';
    el.style.imageRendering = 'pixelated';
    container.appendChild(el);

    this.renderTarget = new THREE.WebGLRenderTarget(480, 270, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      depthBuffer: true,
    });

    this.postMaterial = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: this.renderTarget.texture },
        uDither: { value: 1 },
        uLevels: { value: COLOR_LEVELS },
        uBrightness: { value: 1.0 },
      },
      vertexShader: POST_VERTEX,
      fragmentShader: POST_FRAGMENT,
      depthTest: false,
      depthWrite: false,
    });
    this.postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.postMaterial));
  }

  public get domElement(): HTMLCanvasElement {
    return this.renderer.domElement;
  }

  /** Largura/altura do frame interno, para a proporção das câmeras. */
  public get aspect(): number {
    return this.viewWidth / Math.max(1, this.viewHeight);
  }

  public get label(): string {
    const { width, height } = this.internalSize();
    return `${width}×${height} · dither ${this.ditherOn ? 'ON' : 'OFF'}`;
  }

  public cycleResolution(): void {
    this.resolutionIndex = (this.resolutionIndex + 1) % RENDER_HEIGHTS.length;
    this.resize(this.viewWidth, this.viewHeight);
  }

  public toggleDither(): void {
    this.ditherOn = !this.ditherOn;
    this.postMaterial.uniforms.uDither.value = this.ditherOn ? 1 : 0;
  }

  public setBrightness(brightness: number): void {
    this.postMaterial.uniforms.uBrightness.value = Math.max(0.55, Math.min(1.6, brightness));
  }

  public resize(viewWidth: number, viewHeight: number): void {
    this.viewWidth = Math.max(1, viewWidth);
    this.viewHeight = Math.max(1, viewHeight);
    const { width, height } = this.internalSize();
    this.renderer.setSize(width, height, false);
    this.renderTarget.setSize(width, height);
  }

  /** Compila os shaders da cena (chamar durante o fade para evitar travada). */
  public compile(scene: THREE.Scene, camera: THREE.Camera): void {
    this.renderer.compile(scene, camera);
  }

  /** `overlay` é desenhada por cima da cena, com profundidade própria (objeto em exame). */
  public render(scene: THREE.Scene, camera: THREE.Camera, overlay: THREE.Scene | null = null): void {
    this.renderer.setRenderTarget(this.renderTarget);
    this.renderer.render(scene, camera);
    if (overlay) {
      this.renderer.autoClear = false;
      this.renderer.clearDepth();
      this.renderer.render(overlay, camera);
      this.renderer.autoClear = true;
    }
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.postScene, this.postCamera);
  }

  /**
   * Foto 4:3 do último frame. Só funciona logo após render(), antes de o navegador
   * limpar o canvas. `centerX` (0 a 1) é onde o assunto está na tela.
   */
  public capture(centerX: number): string {
    const source = this.renderer.domElement;
    const height = source.height;
    const width = Math.min(source.width, Math.round((height * 4) / 3));
    const left = Math.max(0, Math.min(source.width - width, Math.round(source.width * centerX - width / 2)));
    const photo = document.createElement('canvas');
    photo.width = width;
    photo.height = height;
    photo.getContext('2d')?.drawImage(source, left, 0, width, height, 0, 0, width, height);
    return photo.toDataURL('image/jpeg', 0.85);
  }

  public dispose(): void {
    this.renderTarget.dispose();
    this.postMaterial.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  private internalSize(): { width: number; height: number } {
    const height = RENDER_HEIGHTS[this.resolutionIndex];
    const width = Math.max(1, Math.round((height * this.viewWidth) / Math.max(1, this.viewHeight)));
    return { width, height };
  }
}
