import { useEffect, useState, type FormEvent } from 'react';
import { useGameStore } from '../store/useGameStore';
import { TypewriterText } from './TypewriterText';

type PcAppId = 'mail' | 'audit' | 'notes' | 'about';

const KEYPAD_BUTTONS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLR', '0', 'OK'];

export function PcModal() {
  const activeModal = useGameStore((s) => s.activeModal);
  const pcUnlocked = useGameStore((s) => s.pcUnlocked);
  const unlockPc = useGameStore((s) => s.unlockPc);
  const closeModal = useGameStore((s) => s.closeModal);

  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [openApp, setOpenApp] = useState<PcAppId>('mail');
  const [selectedPcEmailIdx, setSelectedPcEmailIdx] = useState<number | null>(null);
  const [startMenuOpen, setStartMenuOpen] = useState(false);

  useEffect(() => {
    setPin('');
    setError(false);
    setStartMenuOpen(false);
    setOpenApp('mail');
    setSelectedPcEmailIdx(null);
  }, [activeModal]);

  if (activeModal?.type !== 'pc') return null;

  const tryUnlock = (candidate: string) => {
    if (candidate.trim() === activeModal.password) {
      setError(false);
      setOpenApp('mail');
      setSelectedPcEmailIdx(null);
      unlockPc(activeModal.clue, activeModal.timelineEvents);
    } else {
      setError(true);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    tryUnlock(pin);
  };

  const handleKeypadPress = (key: string) => {
    setError(false);
    if (key === 'CLR') {
      setPin('');
      return;
    }
    if (key === 'OK') {
      tryUnlock(pin);
      return;
    }
    setPin((prev) => (prev.length < 4 ? prev + key : prev));
  };

  const narrativeText = !pcUnlocked
    ? 'Estação bloqueada por PIN de 4 dígitos.'
    : 'Sessão de R. Nogueira desbloqueada.';

  const selectedEmail =
    selectedPcEmailIdx !== null
      ? activeModal.emails[selectedPcEmailIdx] ?? null
      : null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 35,
        background: 'rgba(6, 8, 6, 0.86)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 12,
        pointerEvents: 'auto',
      }}
      onClick={closeModal}
    >
      <div
        className="pp-panel"
        style={{
          width: '94vw',
          maxWidth: 1120,
          maxHeight: '92vh',
          overflowY: 'auto',
          padding: 16,
          color: '#e6e2d3',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingBottom: 8,
            borderBottom: '2px solid #3f443a',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                backgroundColor: '#151813',
                color: '#7dd3fc',
                padding: '3px 9px',
                fontSize: 11.5,
                fontWeight: 700,
                letterSpacing: '0.08em',
              }}
            >
              ESCRIVANINHA • ESTAÇÃO 2010
            </span>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, textTransform: 'uppercase' }}>
              {activeModal.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={closeModal}
            className="pp-bevel-btn"
            style={{ padding: '6px 14px', fontSize: 12, fontWeight: 700 }}
          >
            LEVANTAR DA MESA [ESC]
          </button>
        </div>

        {/* Angled 2010 Office Desk Environment */}
        <div
          style={{
            backgroundColor: '#232721',
            border: '3px solid #151813',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {/* Clean Office Back Wall + Desk Props Layer */}
          <div
            style={{
              position: 'relative',
              padding: '16px 18px 0',
              background: 'linear-gradient(to bottom, #2b3028 0%, #232720 85%, #1a1d18 100%)',
              borderBottom: '4px solid #3a2617',
            }}
          >
            <div
              style={{
                position: 'relative',
                zIndex: 2,
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'center',
                gap: 14,
                paddingTop: 6,
              }}
            >
              {/* Left Side Desk Clutter: CPU Tower + Lamp + Paper Stack + Calculator */}
              <div
                style={{
                  width: 176,
                  flexShrink: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'flex-end',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  {/* 2010 Desktop CPU Tower */}
                  <div
                    style={{
                      width: 74,
                      height: 168,
                      backgroundColor: '#22252a',
                      border: '3px solid #101214',
                      boxShadow: 'inset 3px 0 0 #3a3f47, 5px 0 0 #141619',
                      padding: 6,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                      <div
                        style={{
                          height: 16,
                          backgroundColor: '#15171a',
                          border: '1px solid #3f444e',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'flex-end',
                          paddingRight: 4,
                        }}
                      >
                        <span style={{ width: 8, height: 4, backgroundColor: '#64748b' }} />
                      </div>
                      <div
                        style={{
                          height: 11,
                          backgroundColor: '#15171a',
                          border: '1px solid #3f444e',
                        }}
                      />
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span
                          style={{
                            width: 13,
                            height: 13,
                            borderRadius: '50%',
                            backgroundColor: '#334155',
                            border: '2px solid #0ea5e9',
                          }}
                        />
                        <div style={{ display: 'flex', gap: 4 }}>
                          <span style={{ width: 5, height: 5, backgroundColor: '#4ade80' }} />
                          <span
                            className="pp-blink"
                            style={{ width: 5, height: 5, backgroundColor: '#f59e0b' }}
                          />
                        </div>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                        {Array.from({ length: 5 }).map((_, i) => (
                          <span key={i} style={{ height: 3, backgroundColor: '#111315' }} />
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Desk Lamp + Paper Stack + Calculator */}
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                    <svg viewBox="0 0 70 118" width="66" height="112" shapeRendering="crispEdges">
                      <polygon points="14,20 58,20 46,4 24,4" fill="#3a5247" />
                      <rect x="20" y="20" width="32" height="5" fill="#fef08a" />
                      <polygon points="16,25 58,25 70,118 4,118" fill="#fef08a" opacity="0.09" />
                      <rect x="20" y="20" width="5" height="46" fill="#52525b" />
                      <rect x="24" y="62" width="5" height="44" fill="#3f3f46" />
                      <rect x="10" y="106" width="40" height="10" fill="#27272a" />
                    </svg>

                    {/* Stack of papers + Pocket Calculator */}
                    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6 }}>
                      <div
                        style={{
                          width: 48,
                          backgroundColor: '#e5dfc9',
                          border: '2px solid #3f3a2c',
                          boxShadow: '2px 2px 0 #cfc8b0, 4px 4px 0 #b8b099',
                          padding: '3px 4px',
                          fontSize: 6.5,
                          color: '#292524',
                          fontWeight: 700,
                        }}
                      >
                        RECIBOS
                        <div style={{ marginTop: 2, height: 2, backgroundColor: '#78716c' }} />
                        <div style={{ marginTop: 2, height: 2, width: '75%', backgroundColor: '#78716c' }} />
                      </div>
                      <div
                        style={{
                          width: 30,
                          height: 36,
                          backgroundColor: '#334155',
                          border: '2px solid #0f172a',
                          padding: 3,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 3,
                        }}
                      >
                        <div style={{ height: 8, backgroundColor: '#86efac', border: '1px solid #14532d' }} />
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 2, flex: 1 }}>
                          {Array.from({ length: 9 }).map((_, i) => (
                            <span key={i} style={{ backgroundColor: '#94a3b8' }} />
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Center: 2010 Widescreen Monitor (NO hint sticky note) */}
              <div
                style={{
                  flex: 1,
                  maxWidth: 640,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                }}
              >
                <div
                  style={{
                    position: 'relative',
                    width: '100%',
                    backgroundColor: '#32352f',
                    border: '4px solid #141612',
                    boxShadow:
                      'inset 3px 3px 0 #55594f, inset -4px -3px 0 #1f211c, 8px 6px 0 rgba(0,0,0,0.45)',
                    padding: '12px 14px 10px',
                  }}
                >
                  {/* Inner Screen */}
                  <div
                    style={{
                      position: 'relative',
                      minHeight: 280,
                      backgroundColor: pcUnlocked ? '#1b4752' : '#0b1815',
                      border: '4px solid #11130f',
                      boxShadow: 'inset 0 0 24px rgba(0,0,0,0.65)',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      overflow: 'hidden',
                    }}
                  >
                    {!pcUnlocked ? (
                      <form
                        onSubmit={handleSubmit}
                        style={{
                          position: 'relative',
                          zIndex: 2,
                          padding: 18,
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 24,
                          margin: 'auto 0',
                        }}
                      >
                        <div style={{ maxWidth: 250 }}>
                          <div
                            style={{
                              fontSize: 11.5,
                              fontWeight: 700,
                              color: '#67e8f9',
                              letterSpacing: '0.08em',
                              marginBottom: 6,
                            }}
                          >
                            NOGUEIRA OS 2010 • v2.4
                          </div>
                          <div style={{ fontSize: 15, fontWeight: 700, color: '#e2e8f0', marginBottom: 6 }}>
                            USUÁRIO: R. NOGUEIRA
                          </div>
                          <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 10 }}>
                            Insira o PIN de 4 dígitos:
                          </div>

                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={4}
                            autoFocus
                            value={pin}
                            onChange={(e) => {
                              setError(false);
                              setPin(e.target.value.replace(/\D/g, ''));
                            }}
                            placeholder="____"
                            style={{
                              width: 152,
                              padding: '8px 10px',
                              border: error ? '2px solid #f87171' : '2px solid #38bdf8',
                              backgroundColor: '#040a09',
                              color: '#67e8f9',
                              fontSize: 21,
                              fontWeight: 700,
                              letterSpacing: '0.35em',
                              textAlign: 'center',
                              fontFamily: 'monospace',
                              outline: 'none',
                            }}
                          />

                          {error && (
                            <div style={{ marginTop: 8, fontSize: 11.5, color: '#f87171', fontWeight: 700 }}>
                              ACESSO NEGADO — PIN INCORRETO
                            </div>
                          )}
                        </div>

                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(3, 46px)',
                            gap: 6,
                            backgroundColor: '#13221f',
                            padding: 9,
                            border: '2px solid #2b453f',
                          }}
                        >
                          {KEYPAD_BUTTONS.map((key) => (
                            <button
                              key={key}
                              type="button"
                              onClick={() => handleKeypadPress(key)}
                              className="pp-bevel-btn"
                              style={{
                                height: 36,
                                fontSize: 12,
                                fontWeight: 700,
                                backgroundColor:
                                  key === 'OK'
                                    ? '#2c5e3b'
                                    : key === 'CLR'
                                      ? '#6b2c2c'
                                      : '#35403b',
                              }}
                            >
                              {key}
                            </button>
                          ))}
                        </div>
                      </form>
                    ) : (
                      <>
                        <div
                          style={{
                            position: 'relative',
                            zIndex: 2,
                            flex: 1,
                            display: 'flex',
                            gap: 12,
                            padding: 12,
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 10,
                              width: 82,
                              flexShrink: 0,
                            }}
                          >
                            {(
                              [
                                { id: 'mail', icon: '✉', label: 'Correio' },
                                { id: 'audit', icon: '▦', label: 'Auditoria Q4' },
                                { id: 'notes', icon: '▤', label: 'Notas.txt' },
                              ] as const
                            ).map((item) => (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => {
                                  setOpenApp(item.id);
                                  setSelectedPcEmailIdx(null);
                                  setStartMenuOpen(false);
                                }}
                                style={{
                                  background:
                                    openApp === item.id
                                      ? 'rgba(255,255,255,0.16)'
                                      : 'transparent',
                                  border:
                                    openApp === item.id
                                      ? '1px dashed #bae6fd'
                                      : '1px solid transparent',
                                  color: '#f8fafc',
                                  padding: '5px 4px',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  alignItems: 'center',
                                  gap: 4,
                                  fontFamily: 'monospace',
                                  fontSize: 10.5,
                                }}
                              >
                                <span
                                  style={{
                                    width: 28,
                                    height: 24,
                                    backgroundColor: '#cbd5e1',
                                    color: '#0f172a',
                                    border: '2px solid #1e293b',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: 14,
                                    fontWeight: 700,
                                  }}
                                >
                                  {item.icon}
                                </span>
                                <span>{item.label}</span>
                              </button>
                            ))}
                          </div>

                          <div
                            style={{
                              flex: 1,
                              backgroundColor: '#d4d0c8',
                              color: '#18181b',
                              border: '2px solid #18181b',
                              boxShadow: 'inset 2px 2px 0 #ffffff, inset -2px -2px 0 #71717a',
                              display: 'flex',
                              flexDirection: 'column',
                              minHeight: 210,
                            }}
                          >
                            <div
                              style={{
                                backgroundColor: '#1e3a5f',
                                color: '#f8fafc',
                                padding: '4px 8px',
                                fontSize: 11,
                                fontWeight: 700,
                                display: 'flex',
                                justifyContent: 'space-between',
                              }}
                            >
                              <span>
                                {openApp === 'mail' && 'Correio Eletrônico — Caixa de Saída'}
                                {openApp === 'audit' && 'Planilha — Auditoria_Q4.xls'}
                                {openApp === 'notes' && 'Bloco de Notas — Notas.txt'}
                                {openApp === 'about' && 'Sistema — Nogueira OS 2010'}
                              </span>
                              <span>[ _ ] [ × ]</span>
                            </div>

                            <div style={{ padding: 10, fontSize: 12, lineHeight: 1.45, flex: 1 }}>
                              {openApp === 'mail' &&
                                (selectedEmail ? (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                                    <button
                                      type="button"
                                      onClick={() => setSelectedPcEmailIdx(null)}
                                      style={{
                                        alignSelf: 'flex-start',
                                        backgroundColor: '#e4e4e7',
                                        border: '2px solid #52525b',
                                        padding: '2px 8px',
                                        fontSize: 10.5,
                                        fontWeight: 700,
                                        fontFamily: 'monospace',
                                        cursor: 'pointer',
                                      }}
                                    >
                                      ← Voltar à Caixa ({activeModal.emails.length})
                                    </button>
                                    <div
                                      style={{
                                        backgroundColor: '#f4f1ea',
                                        border: '1px solid #71717a',
                                        padding: '6px 8px',
                                        fontSize: 11,
                                      }}
                                    >
                                      <div>
                                        <strong>DE:</strong> {selectedEmail.from}
                                      </div>
                                      <div>
                                        <strong>PARA:</strong> {selectedEmail.to} ({selectedEmail.time})
                                      </div>
                                      <div>
                                        <strong>ASSUNTO:</strong> {selectedEmail.subject}
                                      </div>
                                    </div>
                                    <div
                                      style={{
                                        backgroundColor: '#ffffff',
                                        border: '1px solid #71717a',
                                        padding: 8,
                                      }}
                                    >
                                      {selectedEmail.body}
                                    </div>
                                    {selectedEmail.attachment && (
                                      <button
                                        type="button"
                                        onClick={() => setOpenApp('audit')}
                                        style={{
                                          alignSelf: 'flex-start',
                                          backgroundColor: '#fef08a',
                                          border: '2px solid #854d0e',
                                          color: '#422006',
                                          padding: '4px 8px',
                                          fontSize: 11,
                                          fontWeight: 700,
                                          fontFamily: 'monospace',
                                          cursor: 'pointer',
                                        }}
                                      >
                                        📎 Abrir Anexo: {selectedEmail.attachment.title}
                                      </button>
                                    )}
                                  </div>
                                ) : (
                                  <div>
                                    <div style={{ fontSize: 10.5, fontWeight: 700, marginBottom: 6, color: '#3f3f46' }}>
                                      MENSAGENS ({activeModal.emails.length}) — CLIQUE PARA ABRIR
                                    </div>
                                    <table
                                      style={{
                                        width: '100%',
                                        borderCollapse: 'collapse',
                                        backgroundColor: '#ffffff',
                                        fontSize: 10.5,
                                      }}
                                    >
                                      <thead>
                                        <tr style={{ backgroundColor: '#a1a1aa', textAlign: 'left' }}>
                                          <th style={{ border: '1px solid #52525b', padding: 4 }}>DE / PARA</th>
                                          <th style={{ border: '1px solid #52525b', padding: 4 }}>ASSUNTO</th>
                                          <th style={{ border: '1px solid #52525b', padding: 4 }}>DATA</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {activeModal.emails.map((email, idx) => (
                                          <tr
                                            key={idx}
                                            onClick={() => setSelectedPcEmailIdx(idx)}
                                            style={{ cursor: 'pointer', backgroundColor: idx % 2 === 0 ? '#ffffff' : '#f4f4f5' }}
                                          >
                                            <td style={{ border: '1px solid #52525b', padding: 4, fontWeight: 700 }}>
                                              {email.from.split('@')[0]}
                                            </td>
                                            <td style={{ border: '1px solid #52525b', padding: 4, color: '#1e3a8a', fontWeight: 700 }}>
                                              {email.attachment ? '📎 ' : ''}
                                              {email.subject}
                                            </td>
                                            <td style={{ border: '1px solid #52525b', padding: 4, whiteSpace: 'nowrap' }}>
                                              {email.time}
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                ))}

                              {openApp === 'audit' && (
                                <div>
                                  <div style={{ fontWeight: 700, marginBottom: 6 }}>
                                    RELATÓRIO DE AUDITORIA PARALELA — Q4
                                  </div>
                                  <table
                                    style={{
                                      width: '100%',
                                      borderCollapse: 'collapse',
                                      backgroundColor: '#ffffff',
                                      fontSize: 11,
                                    }}
                                  >
                                    <thead>
                                      <tr style={{ backgroundColor: '#a1a1aa', textAlign: 'left' }}>
                                        <th style={{ border: '1px solid #52525b', padding: 4 }}>CONTA</th>
                                        <th style={{ border: '1px solid #52525b', padding: 4 }}>RESPONSÁVEL</th>
                                        <th style={{ border: '1px solid #52525b', padding: 4 }}>DESVIO</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      <tr>
                                        <td style={{ border: '1px solid #52525b', padding: 4 }}>NF-Fria #402</td>
                                        <td style={{ border: '1px solid #52525b', padding: 4 }}>C. Vasconcelos</td>
                                        <td style={{ border: '1px solid #52525b', padding: 4, color: '#991b1b', fontWeight: 700 }}>
                                          R$ 110.000,00
                                        </td>
                                      </tr>
                                      <tr>
                                        <td style={{ border: '1px solid #52525b', padding: 4 }}>NF-Fria #418</td>
                                        <td style={{ border: '1px solid #52525b', padding: 4 }}>C. Vasconcelos</td>
                                        <td style={{ border: '1px solid #52525b', padding: 4, color: '#991b1b', fontWeight: 700 }}>
                                          R$ 130.000,00
                                        </td>
                                      </tr>
                                      <tr style={{ backgroundColor: '#fef2f2' }}>
                                        <td colSpan={2} style={{ border: '1px solid #52525b', padding: 4, fontWeight: 700 }}>
                                          TOTAL APURADO
                                        </td>
                                        <td style={{ border: '1px solid #52525b', padding: 4, color: '#991b1b', fontWeight: 700 }}>
                                          R$ 240.000,00
                                        </td>
                                      </tr>
                                    </tbody>
                                  </table>
                                </div>
                              )}

                              {openApp === 'notes' && (
                                <div
                                  style={{
                                    backgroundColor: '#ffffff',
                                    border: '1px solid #71717a',
                                    padding: 9,
                                    minHeight: 145,
                                  }}
                                >
                                  - Conferir contratos originais no cofre antes da reunião.<br />
                                  - Reunião com Carlos às 20h45 (Casa 14).<br />
                                  - Último logout registrado: Segunda-feira, 17:42.
                                </div>
                              )}

                              {openApp === 'about' && (
                                <div style={{ padding: 6 }}>
                                  <strong>NOGUEIRA OS 2010 (v2.4)</strong>
                                  <br />
                                  Estação de Trabalho — Rua das Acácias, Casa 14.
                                  <br />
                                  Acesso protegido por PIN pessoal de 4 dígitos.
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        {startMenuOpen && (
                          <div
                            style={{
                              position: 'absolute',
                              left: 4,
                              bottom: 28,
                              width: 200,
                              backgroundColor: '#d4d0c8',
                              color: '#18181b',
                              border: '2px solid #18181b',
                              boxShadow: 'inset 2px 2px 0 #ffffff, 3px 3px 0 rgba(0,0,0,0.45)',
                              zIndex: 6,
                              display: 'flex',
                            }}
                          >
                            <div
                              style={{
                                width: 22,
                                backgroundColor: '#1e3a5f',
                                color: '#cbd5e1',
                                writingMode: 'vertical-rl',
                                transform: 'rotate(180deg)',
                                fontSize: 10,
                                fontWeight: 700,
                                padding: 4,
                                textAlign: 'center',
                              }}
                            >
                              NOGUEIRA OS
                            </div>
                            <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                              {(
                                [
                                  { id: 'mail', label: '✉ Correio Eletrônico' },
                                  { id: 'audit', label: '▦ Auditoria_Q4.xls' },
                                  { id: 'notes', label: '▤ Notas.txt' },
                                  { id: 'about', label: 'ℹ Sobre o Sistema' },
                                ] as const
                              ).map((entry) => (
                                <button
                                  key={entry.id}
                                  type="button"
                                  onClick={() => {
                                    setOpenApp(entry.id);
                                    setSelectedPcEmailIdx(null);
                                    setStartMenuOpen(false);
                                  }}
                                  style={{
                                    textAlign: 'left',
                                    padding: '6px 8px',
                                    border: 'none',
                                    borderBottom: '1px solid #a1a1aa',
                                    background: 'transparent',
                                    fontFamily: 'monospace',
                                    fontSize: 11,
                                    cursor: 'pointer',
                                  }}
                                >
                                  {entry.label}
                                </button>
                              ))}
                              <button
                                type="button"
                                onClick={closeModal}
                                style={{
                                  textAlign: 'left',
                                  padding: '6px 8px',
                                  border: 'none',
                                  background: '#e4e4e7',
                                  color: '#991b1b',
                                  fontWeight: 700,
                                  fontFamily: 'monospace',
                                  fontSize: 11,
                                  cursor: 'pointer',
                                }}
                              >
                                ⏻ Fechar PC
                              </button>
                            </div>
                          </div>
                        )}

                        <div
                          style={{
                            position: 'relative',
                            zIndex: 3,
                            height: 28,
                            backgroundColor: '#c4c0b6',
                            borderTop: '2px solid #ffffff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '0 6px',
                            color: '#18181b',
                            fontSize: 11,
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => setStartMenuOpen((prev) => !prev)}
                            style={{
                              backgroundColor: startMenuOpen ? '#a1a1aa' : '#d4d0c8',
                              border: '2px solid #18181b',
                              boxShadow: startMenuOpen
                                ? 'inset 1px 1px 0 #52525b'
                                : 'inset 1px 1px 0 #ffffff',
                              padding: '2px 8px',
                              fontFamily: 'monospace',
                              fontSize: 11,
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            ⊞ Iniciar
                          </button>
                          <span style={{ fontWeight: 700, fontSize: 11 }}>21:18 • 2010</span>
                        </div>
                      </>
                    )}

                    <div
                      className="pp-scanlines"
                      style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 5 }}
                    />
                  </div>

                  {/* Monitor Bezel Footer */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginTop: 6,
                      fontSize: 9.5,
                      color: '#a8a29e',
                      fontWeight: 700,
                    }}
                  >
                    <span>FLATRON 2010 • 17"</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <span
                        style={{
                          width: 7,
                          height: 7,
                          backgroundColor: '#4ade80',
                          border: '1px solid #151813',
                          display: 'inline-block',
                        }}
                      />
                      ON
                    </span>
                  </div>
                </div>

                {/* Monitor Neck & Base */}
                <div
                  style={{
                    width: 60,
                    height: 12,
                    backgroundColor: '#252722',
                    borderLeft: '2px solid #141612',
                    borderRight: '2px solid #141612',
                  }}
                />
                <div
                  style={{
                    width: 146,
                    height: 8,
                    backgroundColor: '#363832',
                    border: '2px solid #141612',
                  }}
                />
              </div>

              {/* Right Side Desk Clutter: Pen Cup, Coffee Mug, Stapler, Brass Nameplate, Stacked Folders */}
              <div
                style={{
                  width: 168,
                  flexShrink: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-end',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
                  {/* Stapler */}
                  <svg viewBox="0 0 38 24" width="36" height="22" shapeRendering="crispEdges">
                    <rect x="2" y="16" width="34" height="6" fill="#334155" />
                    <polygon points="4,12 34,6 35,13 4,16" fill="#1e293b" />
                  </svg>

                  {/* Pen cup */}
                  <svg viewBox="0 0 36 72" width="34" height="68" shapeRendering="crispEdges">
                    <rect x="6" y="24" width="24" height="46" fill="#334155" />
                    <rect x="10" y="6" width="4" height="20" fill="#eab308" />
                    <rect x="18" y="10" width="4" height="16" fill="#ef4444" />
                    <rect x="23" y="12" width="3" height="14" fill="#cbd5e1" />
                  </svg>

                  {/* Coffee mug on coaster */}
                  <svg viewBox="0 0 44 48" width="44" height="48" shapeRendering="crispEdges">
                    <rect x="4" y="42" width="32" height="5" fill="#78350f" />
                    <rect x="8" y="12" width="24" height="30" fill="#d6d3d1" />
                    <rect x="32" y="18" width="6" height="14" fill="#a8a29e" />
                    <rect x="11" y="12" width="18" height="4" fill="#451a03" />
                  </svg>
                </div>

                {/* Brass Executive Desk Nameplate */}
                <div
                  style={{
                    width: '88%',
                    backgroundColor: '#5c3a21',
                    border: '2px solid #2b1a0e',
                    padding: '2px 4px',
                    display: 'flex',
                    justifyContent: 'center',
                  }}
                >
                  <div
                    style={{
                      width: '100%',
                      backgroundColor: '#caa34b',
                      color: '#2b2009',
                      fontSize: 8.5,
                      fontWeight: 700,
                      textAlign: 'center',
                      padding: '2px 0',
                      letterSpacing: '0.06em',
                    }}
                  >
                    R. NOGUEIRA
                  </div>
                </div>

                {/* Stacked Manila Folders */}
                <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <div
                    style={{
                      height: 15,
                      backgroundColor: '#c2a773',
                      border: '2px solid #3f3421',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '0 6px',
                      fontSize: 7.5,
                      color: '#292524',
                      fontWeight: 700,
                    }}
                  >
                    <span>CONTRATOS</span>
                    <span style={{ width: 16, height: 6, backgroundColor: '#991b1b' }} />
                  </div>
                  <div
                    style={{
                      height: 16,
                      backgroundColor: '#b39560',
                      border: '2px solid #3f3421',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '0 6px',
                      fontSize: 7.5,
                      color: '#292524',
                      fontWeight: 700,
                    }}
                  >
                    <span>CAIXA 2010</span>
                    <span style={{ width: 16, height: 6, backgroundColor: '#b45309' }} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Angled Mahogany Desk Surface (with loose papers, perspective keyboard & wired mouse) */}
          <div
            style={{
              background:
                'repeating-linear-gradient(0deg, #5c3d26 0px, #5c3d26 10px, #543721 10px, #543721 12px)',
              borderTop: '4px solid #785235',
              borderBottom: '8px solid #362113',
              padding: '14px 24px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 24,
              position: 'relative',
            }}
          >
            {/* Left Desk Prop: Loose Invoices + Notepad */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div
                style={{
                  width: 118,
                  backgroundColor: '#dfd8c0',
                  border: '2px solid #3f3626',
                  transform: 'rotate(-5deg)',
                  padding: '6px 8px',
                  fontSize: 8,
                  color: '#292524',
                  fontWeight: 700,
                  boxShadow: '3px 4px 0 rgba(0,0,0,0.4)',
                }}
              >
                NOTAS FISCAIS
                <br />
                BALANÇO 2010
                <div style={{ marginTop: 4, height: 2, backgroundColor: '#78716c' }} />
                <div style={{ marginTop: 3, height: 2, width: '70%', backgroundColor: '#78716c' }} />
              </div>
            </div>

            {/* Center: Perspective Multi-Row Keyboard with Numpad & LEDs */}
            <div
              style={{
                width: '54%',
                maxWidth: 480,
                backgroundColor: '#2a2c27',
                border: '3px solid #141612',
                boxShadow: 'inset 2px 2px 0 #484b43, 0 6px 0 #141612',
                padding: '7px 10px 9px',
                transform: 'perspective(380px) rotateX(18deg)',
                display: 'flex',
                gap: 10,
              }}
            >
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', gap: 3 }}>
                  {Array.from({ length: 13 }).map((_, i) => (
                    <span key={i} style={{ flex: 1, height: 7, backgroundColor: '#4f524a' }} />
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 3 }}>
                  {Array.from({ length: 12 }).map((_, i) => (
                    <span key={i} style={{ flex: 1, height: 7, backgroundColor: '#4f524a' }} />
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 3 }}>
                  {Array.from({ length: 11 }).map((_, i) => (
                    <span key={i} style={{ flex: 1, height: 7, backgroundColor: '#4f524a' }} />
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  <span style={{ width: 34, height: 7, backgroundColor: '#4f524a' }} />
                  <span style={{ flex: 1, height: 7, backgroundColor: '#61655b' }} />
                  <span style={{ width: 42, height: 7, backgroundColor: '#4f524a' }} />
                </div>
              </div>

              <div style={{ width: 64, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 4, marginBottom: 1 }}>
                  <span style={{ width: 5, height: 3, backgroundColor: '#4ade80' }} />
                  <span style={{ width: 5, height: 3, backgroundColor: '#4ade80' }} />
                  <span style={{ width: 5, height: 3, backgroundColor: '#3f443a' }} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 3 }}>
                  {Array.from({ length: 9 }).map((_, i) => (
                    <span key={i} style={{ height: 7, backgroundColor: '#4f524a' }} />
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 3 }}>
                  <span style={{ flex: 2, height: 7, backgroundColor: '#4f524a' }} />
                  <span style={{ flex: 1, height: 7, backgroundColor: '#4f524a' }} />
                </div>
              </div>
            </div>

            {/* Right: Mousepad, Wired Mouse & Pixel Cable */}
            <div style={{ position: 'relative' }}>
              <svg
                viewBox="0 0 90 22"
                width="90"
                height="22"
                shapeRendering="crispEdges"
                style={{ position: 'absolute', top: -18, left: 10, pointerEvents: 'none' }}
              >
                <rect x="44" y="0" width="3" height="8" fill="#18181b" />
                <rect x="41" y="8" width="3" height="6" fill="#18181b" />
                <rect x="38" y="14" width="3" height="8" fill="#18181b" />
              </svg>
              <div
                style={{
                  width: 90,
                  height: 58,
                  backgroundColor: '#1e293b',
                  border: '2px solid #0f172a',
                  boxShadow: '2px 3px 0 rgba(0,0,0,0.4)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <div
                  style={{
                    width: 26,
                    height: 40,
                    backgroundColor: '#3f423b',
                    border: '2px solid #141612',
                    display: 'flex',
                    flexDirection: 'column',
                    padding: 2,
                    gap: 2,
                  }}
                >
                  <div style={{ display: 'flex', gap: 2, height: 13 }}>
                    <span style={{ flex: 1, backgroundColor: '#575a51' }} />
                    <span style={{ flex: 1, backgroundColor: '#575a51' }} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom typewriter narrative strip */}
        <div
          style={{
            backgroundColor: '#141712',
            border: '2px solid #3f443a',
            padding: '10px 14px',
          }}
        >
          <TypewriterText text={narrativeText} />
        </div>
      </div>
    </div>
  );
}
