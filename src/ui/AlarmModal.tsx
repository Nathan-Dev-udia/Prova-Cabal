import { useEffect, useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { TypewriterText } from './TypewriterText';

type AlarmViewMode = 'logs' | 'sensors';

export function AlarmModal() {
  const activeModal = useGameStore((s) => s.activeModal);
  const closeModal = useGameStore((s) => s.closeModal);
  const [viewMode, setViewMode] = useState<AlarmViewMode>('logs');

  useEffect(() => {
    setViewMode('logs');
  }, [activeModal]);

  if (activeModal?.type !== 'alarm') return null;

  const narrativeText =
    'Memória interna da central acessada. Alterne entre logs e sensores nos botões acima.';

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 35,
        background: 'rgba(6, 8, 6, 0.84)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        pointerEvents: 'auto',
      }}
      onClick={closeModal}
    >
      <div
        className="pp-panel"
        style={{
          width: '88vw',
          maxWidth: 920,
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: 20,
          color: '#e6e2d3',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingBottom: 10,
            borderBottom: '2px solid #3f443a',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                backgroundColor: '#151813',
                color: '#4ade80',
                padding: '4px 10px',
                fontSize: 11.5,
                fontWeight: 700,
                letterSpacing: '0.08em',
              }}
            >
              SECURI-TECH 2010
            </span>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, textTransform: 'uppercase' }}>
              {activeModal.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={closeModal}
            className="pp-bevel-btn"
            style={{ padding: '6px 14px', fontSize: 12, fontWeight: 700 }}
          >
            FECHAR [ESC]
          </button>
        </div>

        {/* Wall surround framing the metallic alarm unit */}
        <div
          style={{
            backgroundColor: '#2c3029',
            border: '3px solid #151813',
            padding: '22px 24px',
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 640,
              backgroundColor: '#3a3e38',
              border: '3px solid #151813',
              boxShadow: 'inset 3px 3px 0 #575c54, inset -3px -3px 0 #232622, 6px 6px 0 rgba(0,0,0,0.45)',
              padding: 20,
            }}
          >
            {/* Status LEDs row */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 14,
                fontSize: 11.5,
                fontWeight: 700,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      backgroundColor: '#4ade80',
                      border: '2px solid #151813',
                    }}
                  />
                  ENERGIA
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#fca5a5' }}>
                  <span
                    className="pp-blink"
                    style={{
                      width: 10,
                      height: 10,
                      backgroundColor: '#ef4444',
                      border: '2px solid #151813',
                    }}
                  />
                  ALERTA ZONA-02
                </span>
              </div>
              <span style={{ color: '#cbd5e1' }}>MEMÓRIA: ULTIMAS 24H</span>
            </div>

            {/* Green-phosphor LCD screen */}
            <div
              style={{
                position: 'relative',
                backgroundColor: '#0c1f14',
                border: '4px solid #151813',
                padding: 16,
                minHeight: 180,
                color: '#86efac',
                fontFamily: 'monospace',
                overflow: 'hidden',
              }}
            >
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
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>ZONA-01 [PORTA PRINCIPAL]:</span>
                    <span style={{ color: '#4ade80', fontWeight: 700 }}>INTACTA (CHAVE)</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>ZONA-02 [JANELA FUNDOS]:</span>
                    <span style={{ color: '#f87171', fontWeight: 700 }}>ROMPIDA 21:15</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>ZONA-03 [COFRE ESCRITÓRIO]:</span>
                    <span style={{ color: '#fde047', fontWeight: 700 }}>ABERTO S/ VIOLAÇÃO</span>
                  </div>
                </div>
              )}

              <div
                className="pp-scanlines"
                style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 3 }}
              />
            </div>

            {/* Interactive Panel Buttons */}
            <div style={{ display: 'flex', gap: 12, marginTop: 14 }}>
              <button
                type="button"
                onClick={() => setViewMode('logs')}
                className="pp-bevel-btn"
                style={{
                  padding: '7px 16px',
                  fontSize: 12.5,
                  fontWeight: 700,
                  backgroundColor: viewMode === 'logs' ? '#2c4c34' : '#3b4036',
                }}
              >
                [ LOGS DE HORÁRIO ]
              </button>
              <button
                type="button"
                onClick={() => setViewMode('sensors')}
                className="pp-bevel-btn"
                style={{
                  padding: '7px 16px',
                  fontSize: 12.5,
                  fontWeight: 700,
                  backgroundColor: viewMode === 'sensors' ? '#2c4c34' : '#3b4036',
                }}
              >
                [ SENSORES ]
              </button>
            </div>
          </div>
        </div>

        {/* Typewriter narrative strip */}
        <div
          style={{
            backgroundColor: '#141712',
            border: '2px solid #3f443a',
            padding: '12px 16px',
          }}
        >
          <TypewriterText text={narrativeText} />
        </div>

        <div
          style={{
            fontSize: 11.5,
            fontWeight: 700,
            color: '#4ade80',
            letterSpacing: '0.06em',
          }}
        >
          [ REGISTRADO NO TELEFONE E NA TIMELINE ]
        </div>
      </div>
    </div>
  );
}
