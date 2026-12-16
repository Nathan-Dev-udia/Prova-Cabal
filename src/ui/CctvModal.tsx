import { useEffect, useMemo, useRef, useState } from 'react';
import type { CctvCamera, CctvEvent } from '../game/caseTypes';
import { useGameStore } from '../store/useGameStore';

type PlaybackSpeed = 1 | 4 | 16 | 60;

const SPEEDS: PlaybackSpeed[] = [1, 4, 16, 60];
/** Velocidade base 1x em minutos de vídeo por segundo real (3 s/s para assistir conforto). */
const BASE_MIN_PER_SEC = 0.05;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function formatClock(minFloat: number): string {
  const totalSec = Math.max(0, Math.floor(minFloat * 60));
  const h = Math.floor(totalSec / 3600) % 24;
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatShortClock(minVal: number): string {
  const mTotal = Math.round(minVal);
  const h = Math.floor(mTotal / 60) % 24;
  const m = mTotal % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function drawPerson(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  walkPhase: number,
  color: string,
  options?: { coat?: boolean; holdingFolder?: boolean; holdingArm?: boolean }
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const legSwing = Math.sin(walkPhase) * 6;
  ctx.fillStyle = color;
  // Cabeça
  ctx.beginPath();
  ctx.arc(0, -44, 6.5, 0, Math.PI * 2);
  ctx.fill();
  // Tronco / casaco
  ctx.fillRect(options?.coat ? -9 : -7, -37, options?.coat ? 18 : 14, 21);
  // Pernas
  ctx.lineWidth = 4;
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.moveTo(-3, -16);
  ctx.lineTo(-3 - legSwing, 0);
  ctx.moveTo(3, -16);
  ctx.lineTo(3 + legSwing, 0);
  ctx.stroke();

  if (options?.holdingFolder) {
    ctx.fillStyle = '#d1d5db';
    ctx.fillRect(6, -30, 8, 10);
  }
  if (options?.holdingArm) {
    ctx.strokeStyle = '#9ca3af';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-7, -33);
    ctx.lineTo(2, -26);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  type: 'sedan' | 'hatch',
  headlightsOn: boolean
) {
  ctx.save();
  ctx.translate(x, y);

  if (headlightsOn) {
    const grad = ctx.createLinearGradient(58, -10, 175, -10);
    grad.addColorStop(0, 'rgba(226, 232, 240, 0.35)');
    grad.addColorStop(1, 'rgba(226, 232, 240, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(56, -16);
    ctx.lineTo(175, -36);
    ctx.lineTo(175, 14);
    ctx.lineTo(56, -4);
    ctx.closePath();
    ctx.fill();
  }

  // Carroceria
  ctx.fillStyle = type === 'sedan' ? '#64748b' : '#94a3b8';
  if (type === 'sedan') {
    ctx.fillRect(-58, -22, 116, 20);
    ctx.fillRect(-34, -38, 62, 18);
  } else {
    ctx.fillRect(-48, -22, 96, 20);
    ctx.fillRect(-38, -38, 56, 18);
  }

  // Vidros
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-29, -34, 24, 12);
  ctx.fillRect(-1, -34, 22, 12);

  // Rodas
  ctx.fillStyle = '#090d12';
  for (const wx of [-32, 30]) {
    ctx.beginPath();
    ctx.arc(wx, -1, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(wx, -1, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#090d12';
  }

  if (headlightsOn) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(54, -18, 4, 6);
  }
  ctx.restore();
}

function drawPlateZoom(ctx: CanvasRenderingContext2D, plate: string, note?: string) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 15, 13, 0.88)';
  ctx.fillRect(434, 46, 190, note ? 62 : 44);
  ctx.strokeStyle = '#6ee7b7';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(434, 46, 190, note ? 62 : 44);
  ctx.fillStyle = '#6ee7b7';
  ctx.font = 'bold 10px monospace';
  ctx.fillText('CAPTURA DE PLACA', 444, 62);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 18px monospace';
  ctx.fillText(plate, 444, 83);
  if (note) {
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 10px monospace';
    ctx.fillText(note, 444, 99);
  }
  ctx.restore();
}

function drawStreetBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // Céu noturno
  ctx.fillStyle = '#090d0b';
  ctx.fillRect(0, 0, w, h);

  // Muro e fachada da Casa 14
  ctx.fillStyle = '#18201b';
  ctx.fillRect(0, 72, 430, 145);
  ctx.fillStyle = '#202b24';
  ctx.fillRect(140, 88, 170, 129); // Portão da garagem/social
  ctx.strokeStyle = '#334139';
  ctx.lineWidth = 2;
  ctx.strokeRect(140, 88, 170, 129);
  ctx.fillStyle = '#9ca3af';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('CASA 14', 198, 110);

  // Beco lateral / esquina à direita
  ctx.fillStyle = '#0d1310';
  ctx.fillRect(430, 72, w - 430, 145);
  ctx.fillStyle = '#3f4d45';
  ctx.font = '10px monospace';
  ctx.fillText('ESQUINA / BECO FUNDOS ->', 452, 130);

  // Poste e cone de luz
  ctx.fillStyle = '#334155';
  ctx.fillRect(390, 28, 6, 189);
  const lamp = ctx.createRadialGradient(393, 38, 4, 393, 185, 195);
  lamp.addColorStop(0, 'rgba(187, 247, 208, 0.22)');
  lamp.addColorStop(1, 'rgba(187, 247, 208, 0)');
  ctx.fillStyle = lamp;
  ctx.fillRect(180, 28, 390, 260);

  // Calçada e asfalto
  ctx.fillStyle = '#242d27';
  ctx.fillRect(0, 217, w, 35);
  ctx.fillStyle = '#141816';
  ctx.fillRect(0, 252, w, h - 252);
  ctx.strokeStyle = '#333b36';
  ctx.setLineDash([22, 18]);
  ctx.beginPath();
  ctx.moveTo(0, 306);
  ctx.lineTo(w, 306);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawBackBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number, brokenWindow: boolean) {
  ctx.fillStyle = '#080c0a';
  ctx.fillRect(0, 0, w, h);

  // Parede dos fundos da casa (escritório à direita)
  ctx.fillStyle = '#19221d';
  ctx.fillRect(230, 56, 360, 184);

  // Muro e portão dos fundos à esquerda
  ctx.fillStyle = '#141b17';
  ctx.fillRect(0, 102, 230, 138);
  ctx.fillStyle = '#1f2b24';
  ctx.fillRect(62, 112, 92, 128);
  ctx.strokeStyle = '#36453c';
  ctx.lineWidth = 2;
  ctx.strokeRect(62, 112, 92, 128);
  ctx.fillStyle = '#9ca3af';
  ctx.font = 'bold 10px monospace';
  ctx.fillText('PORTÃO FUNDOS', 68, 128);

  // Janela do escritório
  ctx.fillStyle = brokenWindow ? '#090d0b' : '#263932';
  ctx.fillRect(352, 96, 132, 78);
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 3;
  ctx.strokeRect(352, 96, 132, 78);
  if (brokenWindow) {
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(352, 96);
    ctx.lineTo(382, 128);
    ctx.moveTo(484, 174);
    ctx.lineTo(448, 146);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(418, 96);
    ctx.lineTo(418, 174);
    ctx.stroke();
  }

  // Grama do quintal
  ctx.fillStyle = '#121a14';
  ctx.fillRect(0, 240, w, h - 240);
}

function drawDvrFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  camera: CctvCamera,
  currentMin: number,
  dateLabel: string,
  activeEvent: CctvEvent | null,
  isPlaying: boolean,
  speed: PlaybackSpeed
) {
  const brokenWindow = camera.id === 'cam_back' && currentMin >= 22 * 60 + 14.3;

  if (camera.id === 'cam_street') {
    drawStreetBackdrop(ctx, w, h);
  } else {
    drawBackBackdrop(ctx, w, h, brokenWindow);
  }

  if (activeEvent) {
    const t = clamp((currentMin - activeEvent.startMin) / activeEvent.durationMin, 0, 1);

    switch (activeEvent.scene) {
      case 'lucas_arrive': {
        const px = 40 + t * 180;
        drawPerson(ctx, px, 238, 1, t * 14, '#cbd5e1');
        break;
      }
      case 'lucas_leave': {
        const px = 220 - t * 190;
        drawPerson(ctx, px, 238, 1.05, t * 16, '#cbd5e1');
        break;
      }
      case 'sedan_arrive': {
        const cx = t < 0.45 ? 40 + (t / 0.45) * 195 : 235;
        drawCar(ctx, cx, 282, 'sedan', t < 0.55);
        if (t >= 0.5) {
          const walkT = (t - 0.5) / 0.5;
          drawPerson(ctx, cx - 8, 265 - walkT * 30, 0.95, walkT * 8, '#cbd5e1');
        }
        if (activeEvent.plate) drawPlateZoom(ctx, activeEvent.plate);
        break;
      }
      case 'sedan_leave': {
        if (t < 0.4) {
          const walkT = t / 0.4;
          drawCar(ctx, 235, 282, 'sedan', false);
          drawPerson(ctx, 226, 232 + walkT * 32, 0.95, walkT * 8, '#cbd5e1');
        } else {
          const driveT = (t - 0.4) / 0.6;
          drawCar(ctx, 235 + driveT * 370, 282, 'sedan', true);
        }
        if (activeEvent.plate) drawPlateZoom(ctx, activeEvent.plate);
        break;
      }
      case 'hatch_arrive': {
        const cx = t < 0.4 ? 610 - (t / 0.4) * 125 : 485;
        drawCar(ctx, cx, 282, 'hatch', false);
        if (t >= 0.45) {
          const walkT = (t - 0.45) / 0.55;
          drawPerson(ctx, cx - 10 + walkT * 75, 265 - walkT * 42, 0.95, walkT * 10, '#94a3b8', { coat: true });
        }
        if (activeEvent.plate) drawPlateZoom(ctx, activeEvent.plate, 'FARÓIS APAGADOS');
        break;
      }
      case 'clara_flee': {
        const px = 225 - t * 210;
        drawPerson(ctx, px, 238, 0.95, t * 20, '#e2e8f0', {
          holdingFolder: true,
          holdingArm: true,
        });
        break;
      }
      case 'back_gate': {
        if (t > 0.25) {
          ctx.fillStyle = '#0b100d';
          ctx.fillRect(62, 112, 92, 128);
          ctx.fillStyle = '#334139';
          ctx.fillRect(148, 112, 18, 128);
        }
        const px = 85 + t * 155;
        drawPerson(ctx, px, 256, 1.05, t * 10, '#94a3b8', { coat: true });
        break;
      }
      case 'back_window': {
        const px = 240 + Math.min(t, 0.45) / 0.45 * 165;
        const py = t < 0.6 ? 252 : 252 - ((t - 0.6) / 0.4) * 78;
        drawPerson(ctx, px, py, 1.05, t * 8, '#94a3b8', { coat: true });
        if (t >= 0.42 && t <= 0.68) {
          ctx.fillStyle = 'rgba(226, 232, 240, 0.65)';
          for (let i = 0; i < 8; i++) {
            const sx = 375 + ((i * 19) % 85);
            const sy = 128 + ((t - 0.42) * 260) + (i % 3) * 14;
            ctx.fillRect(sx, sy, 5, 5);
          }
        }
        break;
      }
    }
  }

  // Ruído sutil de câmera analógica
  ctx.fillStyle = 'rgba(134, 239, 172, 0.03)';
  const bandY = ((currentMin * 180) % h);
  ctx.fillRect(0, bandY, w, 18);

  // Barra superior de telemetria DVR
  ctx.fillStyle = 'rgba(5, 10, 8, 0.72)';
  ctx.fillRect(0, 0, w, 34);
  ctx.fillStyle = '#86efac';
  ctx.font = 'bold 13px monospace';
  ctx.fillText(`${camera.label} — ${camera.locationLabel}`, 14, 22);
  ctx.fillStyle = '#fde047';
  ctx.fillText(`${dateLabel}  ${formatClock(currentMin)}`, w - 216, 22);

  // Indicador inferior
  ctx.fillStyle = 'rgba(5, 10, 8, 0.72)';
  ctx.fillRect(0, h - 26, w, 26);
  ctx.fillStyle = isPlaying ? '#4ade80' : '#94a3b8';
  ctx.font = 'bold 11px monospace';
  ctx.fillText(isPlaying ? `▶ REPRODUZINDO (${speed}x)` : '❚❚ PAUSADO', 14, h - 9);
  ctx.fillStyle = '#6ee7b7';
  ctx.fillText('DVR-NET • RELÓGIO SINCRONIZADO', w - 224, h - 9);
}

export function CctvModal() {
  const activeModal = useGameStore((s) => s.activeModal);
  const closeModal = useGameStore((s) => s.closeModal);
  const timeline = useGameStore((s) => s.timeline);
  const addTimelineEvents = useGameStore((s) => s.addTimelineEvents);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [cameraId, setCameraId] = useState<string>('');
  const [currentMin, setCurrentMin] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<PlaybackSpeed>(4);

  const config = activeModal?.type === 'cctv' ? activeModal.config : null;

  useEffect(() => {
    if (!config) return;
    setCameraId(config.cameras[0]?.id ?? '');
    setCurrentMin(config.startMin);
    setIsPlaying(false);
    setSpeed(4);
  }, [config]);

  const cameraEvents = useMemo(() => {
    if (!config) return [];
    return config.events
      .filter((ev) => ev.cameraId === cameraId)
      .sort((a, b) => a.startMin - b.startMin);
  }, [config, cameraId]);

  const activeCamera = useMemo(() => {
    if (!config) return null;
    return config.cameras.find((c) => c.id === cameraId) ?? config.cameras[0] ?? null;
  }, [config, cameraId]);

  const activeEvent = useMemo(() => {
    return (
      cameraEvents.find(
        (ev) => currentMin >= ev.startMin && currentMin <= ev.startMin + ev.durationMin
      ) ?? null
    );
  }, [cameraEvents, currentMin]);

  const loggedTimelineIds = useMemo(
    () => new Set(timeline.map((item) => item.id)),
    [timeline]
  );

  // Avança o relógio do DVR durante a reprodução
  useEffect(() => {
    if (!config || !isPlaying) return;
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      setCurrentMin((prev) => {
        const next = prev + dt * BASE_MIN_PER_SEC * speed;
        if (next >= config.endMin) {
          setIsPlaying(false);
          return config.endMin;
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [config, isPlaying, speed]);

  // Desenha o quadro atual no canvas 2D
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !config || !activeCamera) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawDvrFrame(
      ctx,
      canvas.width,
      canvas.height,
      activeCamera,
      currentMin,
      config.dateLabel,
      activeEvent,
      isPlaying,
      speed
    );
  }, [config, activeCamera, currentMin, activeEvent, isPlaying, speed]);

  if (activeModal?.type !== 'cctv' || !config || !activeCamera) return null;

  const span = Math.max(1, config.endMin - config.startMin);
  const isEventLogged = activeEvent ? loggedTimelineIds.has(activeEvent.timelineEvent.id) : false;

  const jumpToMotion = (dir: -1 | 1) => {
    if (cameraEvents.length === 0) return;
    if (dir === 1) {
      const next = cameraEvents.find((ev) => ev.startMin > currentMin + 0.15) ?? cameraEvents[0];
      setCurrentMin(next.startMin + 0.05);
    } else {
      const prevList = cameraEvents.filter((ev) => ev.startMin < currentMin - 0.15);
      const prev = prevList[prevList.length - 1] ?? cameraEvents[cameraEvents.length - 1];
      setCurrentMin(prev.startMin + 0.05);
    }
  };

  return (
    <div
      className="pp-screen-on"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 35,
        background: 'rgba(6, 10, 8, 0.55)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        pointerEvents: 'auto',
        animationDelay: '0.65s',
      }}
      onClick={closeModal}
    >
      <div
        style={{
          width: 'min(92vw, 760px)',
          backgroundColor: '#111815',
          border: '3px solid #3c4a42',
          boxShadow: '0 22px 50px rgba(0,0,0,0.85)',
          padding: 14,
          color: '#d1fae5',
          fontFamily: 'monospace',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Seletor de câmeras */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 8 }}>
            {config.cameras.map((cam) => {
              const active = cam.id === activeCamera.id;
              return (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => setCameraId(cam.id)}
                  className="pp-bevel-btn"
                  style={{
                    padding: '6px 12px',
                    fontSize: 12,
                    fontWeight: 700,
                    backgroundColor: active ? '#1f4a32' : '#262e29',
                    color: active ? '#bbf7d0' : '#cbd5e1',
                  }}
                >
                  {cam.label} • {cam.locationLabel}
                </button>
              );
            })}
          </div>
          <span style={{ fontSize: 11.5, color: '#6ee7b7', fontWeight: 700 }}>
            {formatShortClock(config.startMin)} — {formatShortClock(config.endMin)}
          </span>
        </div>

        {/* Tela CRT do DVR */}
        <div style={{ position: 'relative', border: '2px solid #2b3831', backgroundColor: '#050806' }}>
          <canvas
            ref={canvasRef}
            width={640}
            height={360}
            style={{ width: '100%', height: 'auto', display: 'block' }}
          />
          <div
            className="pp-scanlines"
            style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
          />
        </div>

        {/* Linha do tempo do vídeo com marcadores de movimento */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ position: 'relative', height: 14 }}>
            {cameraEvents.map((ev) => {
              const pct = ((ev.startMin - config.startMin) / span) * 100;
              const logged = loggedTimelineIds.has(ev.timelineEvent.id);
              return (
                <button
                  key={ev.id}
                  type="button"
                  title="Ir para detecção de movimento"
                  onClick={() => setCurrentMin(ev.startMin + 0.05)}
                  style={{
                    position: 'absolute',
                    left: `${pct}%`,
                    transform: 'translateX(-50%)',
                    width: 8,
                    height: 12,
                    padding: 0,
                    border: '1px solid #0f172a',
                    backgroundColor: logged ? '#4ade80' : '#f59e0b',
                    cursor: 'pointer',
                  }}
                />
              );
            })}
          </div>
          <input
            type="range"
            aria-label="Linha do tempo do vídeo"
            min={config.startMin}
            max={config.endMin}
            step={0.05}
            value={currentMin}
            onChange={(e) => setCurrentMin(Number(e.target.value))}
            style={{ width: '100%', accentColor: '#4ade80', cursor: 'pointer' }}
          />
        </div>

        {/* Controles de reprodução */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => jumpToMotion(-1)}
              className="pp-bevel-btn"
              style={{ padding: '6px 10px', fontSize: 11.5, fontWeight: 700 }}
            >
              ⏮ MOV
            </button>
            <button
              type="button"
              onClick={() => setCurrentMin((p) => clamp(p - 1, config.startMin, config.endMin))}
              className="pp-bevel-btn"
              style={{ padding: '6px 10px', fontSize: 11.5, fontWeight: 700 }}
            >
              -1m
            </button>
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="pp-bevel-btn"
              style={{
                padding: '6px 14px',
                fontSize: 12,
                fontWeight: 700,
                backgroundColor: isPlaying ? '#5c3b1e' : '#1e462a',
              }}
            >
              {isPlaying ? '❚❚ PAUSAR' : '▶ REPRODUZIR'}
            </button>
            <button
              type="button"
              onClick={() => setCurrentMin((p) => clamp(p + 1, config.startMin, config.endMin))}
              className="pp-bevel-btn"
              style={{ padding: '6px 10px', fontSize: 11.5, fontWeight: 700 }}
            >
              +1m
            </button>
            <button
              type="button"
              onClick={() => jumpToMotion(1)}
              className="pp-bevel-btn"
              style={{ padding: '6px 10px', fontSize: 11.5, fontWeight: 700 }}
            >
              MOV ⏭
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ fontSize: 11, color: '#94a3b8' }}>VEL:</span>
            {SPEEDS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSpeed(s)}
                className="pp-bevel-btn"
                style={{
                  padding: '5px 8px',
                  fontSize: 11,
                  fontWeight: 700,
                  backgroundColor: speed === s ? '#2c4c34' : '#313732',
                }}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>

        {/* Faixa de observação e registro na linha do tempo */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            padding: '8px 10px',
            backgroundColor: '#0a120e',
            border: '1px solid #2b3831',
            minHeight: 42,
          }}
        >
          <span style={{ fontSize: 12, color: activeEvent ? '#e2e8f0' : '#64748b' }}>
            {activeEvent
              ? `[${formatShortClock(activeEvent.startMin)}] ${activeEvent.caption}`
              : 'Sem movimentação relevante neste instante. Use os marcadores MOV ou avance o vídeo.'}
          </span>
          {activeEvent && (
            <button
              type="button"
              disabled={isEventLogged}
              onClick={() => addTimelineEvents([activeEvent.timelineEvent])}
              className="pp-bevel-btn"
              style={{
                padding: '6px 12px',
                fontSize: 11.5,
                fontWeight: 700,
                flexShrink: 0,
                backgroundColor: isEventLogged ? '#1e3a29' : '#2563eb',
                color: '#f8fafc',
                opacity: isEventLogged ? 0.85 : 1,
              }}
            >
              {isEventLogged ? '✓ NA LINHA DO TEMPO' : '+ REGISTRAR NA LINHA DO TEMPO'}
            </button>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={closeModal}
        className="pp-bevel-btn"
        style={{ marginTop: 12, padding: '10px 20px', fontSize: 13, fontWeight: 700 }}
      >
        AFASTAR [E / ESC]
      </button>
    </div>
  );
}
