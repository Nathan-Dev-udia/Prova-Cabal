import { useEffect, useRef } from 'react';
import {
  CITY_BLOCK_CORES,
  HORIZONTAL_ROADS,
  ROAD_HALF_WIDTH,
  STREET_BUILDINGS,
  STREET_PROPS,
  STREET_WORLD_BOUNDS,
  VERTICAL_ROADS,
} from '../game/scenes/sceneData';
import { computeRoadRoute } from '../game/street/roadNavigation';
import { streetMapState } from '../game/street/streetMapState';
import { useGameStore } from '../store/useGameStore';

const MAP_SIZE = 164;
const VIEW_SPAN = 96;

export function Minimap() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const openMap = useGameStore((s) => s.setMapOpen);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;

    const draw = () => {
      const scale = MAP_SIZE / VIEW_SPAN;
      const cx = streetMapState.playerX;
      const cz = streetMapState.playerZ;
      const toX = (wx: number) => MAP_SIZE * 0.5 + (wx - cx) * scale;
      const toY = (wz: number) => MAP_SIZE * 0.5 + (wz - cz) * scale;

      ctx.clearRect(0, 0, MAP_SIZE, MAP_SIZE);
      ctx.save();
      ctx.beginPath();
      ctx.arc(MAP_SIZE * 0.5, MAP_SIZE * 0.5, MAP_SIZE * 0.5 - 1, 0, Math.PI * 2);
      ctx.clip();

      // Fundo do bairro
      ctx.fillStyle = '#0b121c';
      ctx.fillRect(0, 0, MAP_SIZE, MAP_SIZE);

      // Núcleos dos quarteirões (parque em verde)
      for (const b of CITY_BLOCK_CORES) {
        ctx.fillStyle = b.kind === 'park' ? '#143322' : '#1b2636';
        ctx.fillRect(toX(b.minX), toY(b.minZ), (b.maxX - b.minX) * scale, (b.maxZ - b.minZ) * scale);
      }

      // Ruas horizontais e transversais
      ctx.fillStyle = '#293548';
      const worldW = STREET_WORLD_BOUNDS.maxX - STREET_WORLD_BOUNDS.minX;
      const worldD = STREET_WORLD_BOUNDS.maxZ - STREET_WORLD_BOUNDS.minZ;
      const roadW = ROAD_HALF_WIDTH * 2 * scale;
      for (const rz of HORIZONTAL_ROADS) {
        ctx.fillRect(toX(STREET_WORLD_BOUNDS.minX), toY(rz - ROAD_HALF_WIDTH), worldW * scale, roadW);
      }
      for (const rx of VERTICAL_ROADS) {
        ctx.fillRect(toX(rx - ROAD_HALF_WIDTH), toY(STREET_WORLD_BOUNDS.minZ), roadW, worldD * scale);
      }

      // Faixas tracejadas amarelas
      ctx.fillStyle = 'rgba(202, 138, 4, 0.7)';
      for (const rz of HORIZONTAL_ROADS) {
        for (let wx = STREET_WORLD_BOUNDS.minX + 8; wx <= STREET_WORLD_BOUNDS.maxX - 8; wx += 5.5) {
          if (VERTICAL_ROADS.some((rx) => Math.abs(wx - rx) < ROAD_HALF_WIDTH + 1.8)) continue;
          ctx.fillRect(toX(wx - 1.2), toY(rz) - 0.5, 2.4 * scale, 1);
        }
      }
      for (const rx of VERTICAL_ROADS) {
        for (let wz = STREET_WORLD_BOUNDS.minZ + 8; wz <= STREET_WORLD_BOUNDS.maxZ - 8; wz += 5.5) {
          if (HORIZONTAL_ROADS.some((rz) => Math.abs(wz - rz) < ROAD_HALF_WIDTH + 1.8)) continue;
          ctx.fillRect(toX(rx) - 0.5, toY(wz - 1.2), 1, 2.4 * scale);
        }
      }

      // Prédios da Rua das Acácias (Casa 14 âmbar, 2ª DP azul)
      STREET_BUILDINGS.forEach((b, index) => {
        if (b.style === 'baldio') return;
        const bx = toX(b.x - b.width * 0.5);
        const by = toY(b.z - b.depth * 0.5);
        const bw = b.width * scale;
        const bh = b.depth * scale;
        const isCasa14 = index === 1;
        const isPrecinct = index === 5;
        ctx.fillStyle = isCasa14 ? '#d97706' : isPrecinct ? '#2563eb' : '#475569';
        ctx.fillRect(bx, by, bw, bh);
        if (isCasa14 || isPrecinct) {
          ctx.strokeStyle = isCasa14 ? '#fde68a' : '#93c5fd';
          ctx.lineWidth = 1;
          ctx.strokeRect(bx, by, bw, bh);
        }
      });

      // Rota GPS ativa
      const waypoint = useGameStore.getState().mapWaypoint;
      if (waypoint) {
        const route = computeRoadRoute(cx, cz, waypoint.x, waypoint.z);
        if (route.length >= 2) {
          ctx.strokeStyle = '#c084fc';
          ctx.lineWidth = 2.6;
          ctx.lineJoin = 'round';
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(toX(route[0].x), toY(route[0].z));
          for (let i = 1; i < route.length; i++) {
            ctx.lineTo(toX(route[i].x), toY(route[i].z));
          }
          ctx.stroke();
        }
        // Pino de destino
        const wx = toX(waypoint.x);
        const wy = toY(waypoint.z);
        ctx.fillStyle = '#c084fc';
        ctx.beginPath();
        ctx.arc(wx, wy, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      // Viaturas e carros estacionados
      ctx.fillStyle = '#64748b';
      for (const car of STREET_PROPS.parkedCars) {
        const len = (car.kind === 'hatch' ? 3.7 : 4.2) * scale;
        ctx.fillRect(toX(car.x) - len * 0.5, toY(car.z) - 0.9 * scale, len, 1.8 * scale);
      }
      const activeCaseId = useGameStore.getState().activeCaseId;
      if (activeCaseId === 'case_01') {
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(toX(STREET_PROPS.policeSedan.x) - 2.1 * scale, toY(STREET_PROPS.policeSedan.z) - 0.9 * scale, 4.2 * scale, 1.8 * scale);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(toX(STREET_PROPS.policeVan.x) - 2.3 * scale, toY(STREET_PROPS.policeVan.z) - 1.0 * scale, 4.6 * scale, 2.0 * scale);
      } else if (activeCaseId === 'case_prologo') {
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(toX(-8.5) - 2.1 * scale, toY(3.5) - 0.9 * scale, 4.2 * scale, 1.8 * scale);
      }

      // Carro do jogador quando estacionado
      if (!streetMapState.isDriving) {
        ctx.save();
        ctx.translate(toX(streetMapState.carX), toY(streetMapState.carZ));
        ctx.rotate(-streetMapState.carHeading);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(-2.1 * scale, -0.9 * scale, 4.2 * scale, 1.8 * scale);
        ctx.restore();
      }

      // Jogador no centro do radar
      ctx.save();
      ctx.translate(MAP_SIZE * 0.5, MAP_SIZE * 0.5);
      ctx.rotate(-streetMapState.playerHeading);
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#090d14';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(6.5, 0);
      ctx.lineTo(-4.5, -4);
      ctx.lineTo(-2.5, 0);
      ctx.lineTo(-4.5, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.restore();

      // Borda circular e indicador N
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(MAP_SIZE * 0.5, MAP_SIZE * 0.5, MAP_SIZE * 0.5 - 1.5, 0, Math.PI * 2);
      ctx.stroke();

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 16,
        right: 16,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 6,
        pointerEvents: 'auto',
      }}
    >
      <div
        onClick={() => openMap(true)}
        title="Abrir Mapa Completo [M]"
        style={{
          position: 'relative',
          width: MAP_SIZE,
          height: MAP_SIZE,
          borderRadius: '50%',
          overflow: 'hidden',
          cursor: 'pointer',
          boxShadow: '0 10px 24px rgba(0, 0, 0, 0.55)',
          background: '#0b121c',
        }}
      >
        <canvas ref={canvasRef} width={MAP_SIZE} height={MAP_SIZE} style={{ display: 'block' }} />
        <div
          style={{
            position: 'absolute',
            top: 4,
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'rgba(15, 23, 42, 0.9)',
            border: '1px solid rgba(250, 204, 21, 0.5)',
            borderRadius: 999,
            padding: '1px 6px',
            fontSize: 9,
            fontWeight: 800,
            color: '#facc15',
            pointerEvents: 'none',
          }}
        >
          N
        </div>
      </div>

      <button
        type="button"
        onClick={() => openMap(true)}
        style={{
          cursor: 'pointer',
          background: 'rgba(15, 23, 42, 0.85)',
          border: '1px solid rgba(148, 163, 184, 0.35)',
          borderRadius: 999,
          padding: '3px 10px',
          fontSize: 11,
          fontWeight: 600,
          color: '#e2e8f0',
        }}
      >
        [M] Mapa e Rota
      </button>
    </div>
  );
}
