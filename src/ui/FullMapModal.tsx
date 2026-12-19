import { useEffect, useRef, type MouseEvent } from 'react';
import {
  CITY_BLOCK_CORES,
  HORIZONTAL_ROADS,
  ROAD_HALF_WIDTH,
  STREET_BUILDINGS,
  STREET_PROPS,
  STREET_WORLD_BOUNDS,
  VERTICAL_ROADS,
} from '../game/scenes/sceneData';
import { computeRoadRoute, routeDistance } from '../game/street/roadNavigation';
import { streetMapState } from '../game/street/streetMapState';
import { useGameStore } from '../store/useGameStore';

const CANVAS_W = 760;
const CANVAS_H = 420;
const WORLD_W = STREET_WORLD_BOUNDS.maxX - STREET_WORLD_BOUNDS.minX;
const WORLD_H = STREET_WORLD_BOUNDS.maxZ - STREET_WORLD_BOUNDS.minZ;

export function FullMapModal() {
  const isMapOpen = useGameStore((s) => s.isMapOpen);
  const mapWaypoint = useGameStore((s) => s.mapWaypoint);
  const setMapOpen = useGameStore((s) => s.setMapOpen);
  const setMapWaypoint = useGameStore((s) => s.setMapWaypoint);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!isMapOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const scale = Math.min((CANVAS_W - 36) / WORLD_W, (CANVAS_H - 36) / WORLD_H);
    const offsetX = (CANVAS_W - WORLD_W * scale) * 0.5;
    const offsetY = (CANVAS_H - WORLD_H * scale) * 0.5;
    const toX = (wx: number) => offsetX + (wx - STREET_WORLD_BOUNDS.minX) * scale;
    const toY = (wz: number) => offsetY + (wz - STREET_WORLD_BOUNDS.minZ) * scale;

    ctx.fillStyle = '#090f18';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Núcleos dos 9 quarteirões (parque em verde)
    for (const b of CITY_BLOCK_CORES) {
      const bx = toX(b.minX);
      const by = toY(b.minZ);
      const bw = (b.maxX - b.minX) * scale;
      const bh = (b.maxZ - b.minZ) * scale;
      ctx.fillStyle = b.kind === 'park' ? '#143322' : '#182232';
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = b.kind === 'park' ? '#22543d' : '#263449';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, bw, bh);
    }

    // Malha viária
    ctx.fillStyle = '#263142';
    const roadPx = ROAD_HALF_WIDTH * 2 * scale;
    for (const rz of HORIZONTAL_ROADS) {
      ctx.fillRect(toX(STREET_WORLD_BOUNDS.minX), toY(rz - ROAD_HALF_WIDTH), WORLD_W * scale, roadPx);
    }
    for (const rx of VERTICAL_ROADS) {
      ctx.fillRect(toX(rx - ROAD_HALF_WIDTH), toY(STREET_WORLD_BOUNDS.minZ), roadPx, WORLD_H * scale);
    }

    // Tracejado central
    ctx.fillStyle = 'rgba(202, 138, 4, 0.75)';
    for (const rz of HORIZONTAL_ROADS) {
      for (let wx = STREET_WORLD_BOUNDS.minX + 8; wx <= STREET_WORLD_BOUNDS.maxX - 8; wx += 5.5) {
        if (VERTICAL_ROADS.some((rx) => Math.abs(wx - rx) < ROAD_HALF_WIDTH + 1.8)) continue;
        ctx.fillRect(toX(wx - 1.2), toY(rz) - 0.6, 2.4 * scale, 1.2);
      }
    }
    for (const rx of VERTICAL_ROADS) {
      for (let wz = STREET_WORLD_BOUNDS.minZ + 8; wz <= STREET_WORLD_BOUNDS.maxZ - 8; wz += 5.5) {
        if (HORIZONTAL_ROADS.some((rz) => Math.abs(wz - rz) < ROAD_HALF_WIDTH + 1.8)) continue;
        ctx.fillRect(toX(rx) - 0.6, toY(wz - 1.2), 1.2, 2.4 * scale);
      }
    }

    // Prédios da Rua das Acácias
    STREET_BUILDINGS.forEach((b, index) => {
      if (b.style === 'baldio') {
        ctx.fillStyle = '#1b2b1e';
        ctx.fillRect(toX(b.x - b.width * 0.5), toY(b.z - b.depth * 0.5), b.width * scale, b.depth * scale);
        return;
      }
      const isCasa14 = index === 1;
      const isPrecinct = index === 5;
      const bx = toX(b.x - b.width * 0.5);
      const by = toY(b.z - b.depth * 0.5);
      const bw = b.width * scale;
      const bh = b.depth * scale;
      ctx.fillStyle = isCasa14 ? '#b45309' : isPrecinct ? '#1d4ed8' : '#475569';
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = isCasa14 ? '#fbbf24' : isPrecinct ? '#60a5fa' : '#64748b';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, bw, bh);
    });

    // Nomes dos bairros (sutis)
    ctx.fillStyle = 'rgba(148, 163, 184, 0.42)';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BAIRRO INDUSTRIAL', toX(-65), toY(-71));
    ctx.fillText('CENTRO FINANCEIRO', toX(0), toY(-63));
    ctx.fillText('JARDIM SÃO LUCAS', toX(65), toY(-71));
    ctx.fillText('VILA DAS ACÁCIAS', toX(0), toY(27));

    // Nomes das vias
    ctx.fillStyle = 'rgba(203, 213, 225, 0.75)';
    ctx.font = 'bold 9.5px monospace';
    ctx.fillText('AV. PERIMETRAL N.', toX(0), toY(-88));
    ctx.fillText('AV. DAS TORRES', toX(0), toY(-44));
    ctx.fillText('RUA DAS ACÁCIAS', toX(-64), toY(0));
    ctx.fillText('RUA DAS ACÁCIAS', toX(64), toY(0));
    ctx.fillText('AV. SUL', toX(0), toY(44));

    ctx.save();
    ctx.translate(toX(-42), toY(-22));
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('AV. CENTRAL O.', 0, 0);
    ctx.restore();
    ctx.save();
    ctx.translate(toX(42), toY(-22));
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('AV. CENTRAL L.', 0, 0);
    ctx.restore();

    // Marcadores dos locais principais
    const labels: { x: number; z: number; text: string; bg: string; fg: string }[] = [
      { x: -9, z: -11.5, text: 'CASA 14', bg: '#78350f', fg: '#fde68a' },
      { x: 16, z: 11.5, text: 'Nº 18', bg: '#3f4a32', fg: '#ecfccb' },
      { x: -3, z: 11.5, text: '2ª DP', bg: '#1e3a8a', fg: '#bae6fd' },
      { x: 23, z: -11.5, text: 'HOTEL', bg: '#3f1d2b', fg: '#fecdd3' },
      { x: -21, z: 11.5, text: 'BAR NOIR', bg: '#1e293b', fg: '#fde047' },
      { x: -58, z: -11.5, text: 'MERCADO', bg: '#1e293b', fg: '#bbf7d0' },
      { x: 73, z: -11.5, text: 'EDIFÍCIO', bg: '#1e293b', fg: '#bae6fd' },
      // Novos marcos dos bairros expandidos
      { x: 0, z: -72, text: 'PRAÇA CENTRAL', bg: '#14532d', fg: '#bbf7d0' },
      { x: -11, z: -55.5, text: 'BANCO AG. 04', bg: '#78350f', fg: '#fef08a' },
      { x: -74, z: -55.5, text: 'DIST. NORTE', bg: '#334155', fg: '#fde047' },
      { x: 58, z: -55.5, text: 'PRONTO-SOCORRO', bg: '#7f1d1d', fg: '#fecaca' },
      { x: 58, z: -32.5, text: 'PARÓQUIA', bg: '#451a03', fg: '#fde68a' },
    ];
    ctx.font = 'bold 9px monospace';
    for (const lbl of labels) {
      const lx = toX(lbl.x);
      const ly = toY(lbl.z);
      const w = ctx.measureText(lbl.text).width + 8;
      ctx.fillStyle = lbl.bg;
      ctx.fillRect(lx - w * 0.5, ly - 7, w, 14);
      ctx.fillStyle = lbl.fg;
      ctx.fillText(lbl.text, lx, ly);
    }

    // Viaturas e carro estacionado do jogador
    const activeCaseId = useGameStore.getState().activeCaseId;
    if (activeCaseId === 'case_01') {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(toX(STREET_PROPS.policeSedan.x) - 6, toY(STREET_PROPS.policeSedan.z) - 3, 12, 6);
    } else if (activeCaseId === 'case_prologo') {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(toX(-8.5) - 6, toY(3.5) - 3, 12, 6);
    }
    if (!streetMapState.isDriving) {
      ctx.save();
      ctx.translate(toX(streetMapState.carX), toY(streetMapState.carZ));
      ctx.rotate(-streetMapState.carHeading);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-8, -3.5, 16, 7);
      ctx.restore();
    }

    // Rota GPS se definida
    if (mapWaypoint) {
      const route = computeRoadRoute(
        streetMapState.playerX,
        streetMapState.playerZ,
        mapWaypoint.x,
        mapWaypoint.z
      );
      if (route.length >= 2) {
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 3.2;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(toX(route[0].x), toY(route[0].z));
        for (let i = 1; i < route.length; i++) {
          ctx.lineTo(toX(route[i].x), toY(route[i].z));
        }
        ctx.stroke();
      }
      const wx = toX(mapWaypoint.x);
      const wy = toY(mapWaypoint.z);
      ctx.fillStyle = '#c084fc';
      ctx.beginPath();
      ctx.arc(wx, wy, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }

    // Posição atual do jogador
    ctx.save();
    ctx.translate(toX(streetMapState.playerX), toY(streetMapState.playerZ));
    ctx.rotate(-streetMapState.playerHeading);
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#090d14';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-5.5, -5);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-5.5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }, [isMapOpen, mapWaypoint]);

  if (!isMapOpen) return null;

  const handleCanvasClick = (event: MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * CANVAS_W;
    const py = ((event.clientY - rect.top) / rect.height) * CANVAS_H;

    const scale = Math.min((CANVAS_W - 36) / WORLD_W, (CANVAS_H - 36) / WORLD_H);
    const offsetX = (CANVAS_W - WORLD_W * scale) * 0.5;
    const offsetY = (CANVAS_H - WORLD_H * scale) * 0.5;

    const wx = Math.max(
      STREET_WORLD_BOUNDS.minX + 2,
      Math.min(STREET_WORLD_BOUNDS.maxX - 2, (px - offsetX) / scale + STREET_WORLD_BOUNDS.minX)
    );
    const wz = Math.max(
      STREET_WORLD_BOUNDS.minZ + 2,
      Math.min(STREET_WORLD_BOUNDS.maxZ - 2, (py - offsetY) / scale + STREET_WORLD_BOUNDS.minZ)
    );
    setMapWaypoint({ x: wx, z: wz, label: 'Destino marcado' });
  };

  const routeMeters = mapWaypoint
    ? Math.round(
        routeDistance(
          computeRoadRoute(
            streetMapState.playerX,
            streetMapState.playerZ,
            mapWaypoint.x,
            mapWaypoint.z
          )
        )
      )
    : 0;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 40,
        background: 'rgba(2, 6, 23, 0.82)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
      onClick={() => setMapOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#0f172a',
          border: '1px solid rgba(148, 163, 184, 0.35)',
          borderRadius: 12,
          padding: 18,
          maxWidth: 820,
          width: '100%',
          color: '#f1f5f9',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.65)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 12,
          }}
        >
          <div>
            <div style={{ fontSize: 17, fontWeight: 700, color: '#fef08a' }}>
              Mapa do Bairro — GPS
            </div>
            <div style={{ fontSize: 12, color: '#94a3b8' }}>
              Clique em qualquer rua ou quarteirão para traçar a rota até o destino.
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMapOpen(false)}
            style={{
              cursor: 'pointer',
              background: '#1e293b',
              border: '1px solid rgba(148, 163, 184, 0.35)',
              borderRadius: 6,
              padding: '6px 12px',
              color: '#e2e8f0',
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            Fechar [M / Esc]
          </button>
        </div>

        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          onClick={handleCanvasClick}
          style={{
            width: '100%',
            height: 'auto',
            display: 'block',
            cursor: 'crosshair',
            borderRadius: 8,
            border: '1px solid rgba(148, 163, 184, 0.25)',
          }}
        />

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            marginTop: 12,
          }}
        >
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setMapWaypoint({ x: -9, z: -3.2, label: 'Casa 14' })}
              style={quickBtnStyle('#b45309', '#fde68a')}
            >
              Ir para Casa 14
            </button>
            <button
              type="button"
              onClick={() => setMapWaypoint({ x: 16, z: 3.2, label: 'Nº 18' })}
              style={quickBtnStyle('#3f6212', '#ecfccb')}
            >
              Ir para Nº 18
            </button>
            <button
              type="button"
              onClick={() => setMapWaypoint({ x: -3, z: 3.2, label: '2ª DP' })}
              style={quickBtnStyle('#1d4ed8', '#dbeafe')}
            >
              Ir para 2ª DP
            </button>
            <button
              type="button"
              onClick={() =>
                setMapWaypoint({
                  x: streetMapState.carX,
                  z: streetMapState.carZ,
                  label: 'Meu Carro',
                })
              }
              style={quickBtnStyle('#0e7490', '#cffafe')}
            >
              Marcar Meu Carro
            </button>
            {mapWaypoint && (
              <button
                type="button"
                onClick={() => setMapWaypoint(null)}
                style={quickBtnStyle('#334155', '#e2e8f0')}
              >
                Limpar Rota
              </button>
            )}
          </div>

          <div style={{ fontSize: 12, color: mapWaypoint ? '#d8b4fe' : '#64748b', fontWeight: 600 }}>
            {mapWaypoint
              ? `Rota ativa: ${mapWaypoint.label ?? 'Destino'} (~${routeMeters} m)`
              : 'Nenhuma rota definida'}
          </div>
        </div>
      </div>
    </div>
  );
}

function quickBtnStyle(bg: string, fg: string) {
  return {
    cursor: 'pointer',
    background: bg,
    color: fg,
    border: '1px solid rgba(255, 255, 255, 0.18)',
    borderRadius: 6,
    padding: '6px 11px',
    fontSize: 12,
    fontWeight: 600,
  } as const;
}
