import { useEffect, useState } from 'react';
import { selectGameClock, useGameStore } from '../store/useGameStore';

/** Soma minutos a um horário HH:MM. */
function shiftClock(clock: string, minutes: number): string {
  const [h, m] = clock.split(':').map(Number);
  const total = (((h * 60 + m + minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

type AlarmViewMode = 'logs' | 'sensors';

export function AlarmModal() {
  const activeModal = useGameStore((s) => s.activeModal);
  const closeModal = useGameStore((s) => s.closeModal);
  const gameClock = useGameStore(selectGameClock);
  const [viewMode, setViewMode] = useState<AlarmViewMode>('logs');

  useEffect(() => {
    setViewMode('logs');
  }, [activeModal]);

  if (activeModal?.type !== 'alarm') return null;

  return (
    <div
      className="pp-screen-on"
      style={{ position: 'fixed', inset: 0, zIndex: 35, pointerEvents: 'none', animationDelay: '0.75s' }}
    >
      {/* Mesmo tamanho na tela que o visor 3D (0,34 x 0,24 m no enquadramento de Inspection.ts) */}
      <div
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '79.2vh',
          height: '55.9vh',
          maxWidth: '96vw',
          overflowY: 'auto',
          backgroundColor: '#0c1f14',
          padding: '2.2vh 2.6vh',
          color: '#86efac',
          fontFamily: 'monospace',
          pointerEvents: 'auto',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: '#4ade80', marginBottom: 10 }}>
          <span>SECURI-TECH 2010 • MEMÓRIA 24H</span>
          <span>RELÓGIO {shiftClock(gameClock, activeModal.clockOffsetMin)}</span>
        </div>
              {viewMode === 'logs' ? (
                <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ fontSize: 11.5, color: '#4ade80', fontWeight: 700, marginBottom: 2 }}>
                    &gt; REGISTRO CRONOLÓGICO DE EVENTOS
                  </div>
                  {activeModal.logs.map((entry, idx) => (
                    <div
                      key={`${entry.time}-${idx}`}
                      style={{
                        display: 'flex',
                        gap: 12,
                        fontSize: 13.5,
                        borderBottom:
                          idx < activeModal.logs.length - 1
                            ? '1px dashed rgba(74, 222, 128, 0.28)'
                            : 'none',
                        paddingBottom: idx < activeModal.logs.length - 1 ? 8 : 0,
                      }}
                    >
                      <span style={{ color: '#fde047', fontWeight: 700, flexShrink: 0 }}>
                        [{entry.time}]
                      </span>
                      <span>{entry.event}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13.5 }}>
                  <div style={{ fontSize: 11.5, color: '#4ade80', fontWeight: 700 }}>
                    &gt; DIAGNÓSTICO DE SENSORES PERIMETRAIS
                  </div>
                  {activeModal.sensors.map((sensor) => (
                    <div key={sensor.label} style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>{sensor.label}:</span>
                      <span style={{ color: sensor.tone === 'ok' ? '#4ade80' : '#f87171', fontWeight: 700 }}>
                        {sensor.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}

        <div
          className="pp-scanlines"
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 3 }}
        />
      </div>

      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: '1.5vh',
          display: 'flex',
          justifyContent: 'center',
          gap: 12,
          pointerEvents: 'auto',
        }}
      >
        {(
          [
            { id: 'logs', label: 'REGISTROS' },
            { id: 'sensors', label: 'SENSORES' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setViewMode(tab.id)}
            className="pp-bevel-btn"
            style={{
              padding: '10px 20px',
              fontSize: 13,
              fontWeight: 700,
              backgroundColor: viewMode === tab.id ? '#2c4c34' : '#3b4036',
            }}
          >
            {tab.label}
          </button>
        ))}
        <button
          type="button"
          onClick={closeModal}
          className="pp-bevel-btn"
          style={{ padding: '10px 20px', fontSize: 13, fontWeight: 700 }}
        >
          AFASTAR [E]
        </button>
      </div>
    </div>
  );
}
