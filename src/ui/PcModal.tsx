import { useEffect, useState, type FormEvent } from 'react';
import { selectGameClock, useGameStore } from '../store/useGameStore';

type PcAppId = 'mail' | 'audit' | 'notes' | 'about';

const KEYPAD_BUTTONS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLR', '0', 'OK'];

export function PcModal() {
  const activeModal = useGameStore((s) => s.activeModal);
  const pcUnlocked = useGameStore((s) => s.pcUnlocked);
  const unlockPc = useGameStore((s) => s.unlockPc);
  const closeModal = useGameStore((s) => s.closeModal);

  const gameClock = useGameStore(selectGameClock);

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

  const { sheet } = activeModal.config;

  const tryUnlock = (candidate: string) => {
    if (candidate.trim() === activeModal.config.password) {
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

  const selectedEmail =
    selectedPcEmailIdx !== null
      ? activeModal.config.emails[selectedPcEmailIdx] ?? null
      : null;

  return (
    <div
      className="pp-screen-on"
      style={{ position: 'fixed', inset: 0, zIndex: 35, pointerEvents: 'none', animationDelay: '1.25s' }}
    >
      {/* Mesmo tamanho na tela que o monitor 3D (0,35 x 0,27 m no enquadramento de Inspection.ts) */}
      <div
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '80.4vh',
          height: '62vh',
          maxWidth: '96vw',
          pointerEvents: 'auto',
        }}
      >
        {/* Post-it da dica colado na moldura (opcional) */}
        {!pcUnlocked && activeModal.config.hint && (
          <div
            style={{
              position: 'absolute',
              // Cobre exatamente o post-it do monitor 3D
              top: '-7.9vh',
              right: '-10.5vh',
              zIndex: 7,
              width: '18.6vh',
              height: '18.6vh',
              padding: '1.6vh',
              backgroundColor: '#fde047',
              color: '#1f1c0b',
              fontFamily: 'monospace',
              fontSize: '2.1vh',
              fontWeight: 700,
              lineHeight: 1.35,
            }}
          >
            {activeModal.config.hint}
          </div>
        )}

        <div
          style={{
            position: 'relative',
            height: '100%',
            backgroundColor: pcUnlocked ? '#1b4752' : '#0b1815',
            boxShadow: 'inset 0 0 24px rgba(0,0,0,0.65)',
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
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
                            USUÁRIO: C. NOGUEIRA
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
                            minHeight: 0,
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
                                { id: 'audit', icon: '▦', label: 'Auditoria' },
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
                              minHeight: 0,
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
                                {openApp === 'mail' && 'Correio Eletrônico — Recebidos e Enviados'}
                                {openApp === 'audit' && `Planilha — ${sheet.filename}`}
                                {openApp === 'notes' && 'Bloco de Notas — Notas.txt'}
                                {openApp === 'about' && 'Sistema — Nogueira OS 2010'}
                              </span>
                              <span>[ _ ] [ × ]</span>
                            </div>

                            <div style={{ padding: 10, fontSize: 13.5, lineHeight: 1.45, flex: 1, overflowY: 'auto' }}>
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
                                        fontSize: 12.5,
                                        fontWeight: 700,
                                        fontFamily: 'monospace',
                                        cursor: 'pointer',
                                      }}
                                    >
                                      ← Voltar à Caixa ({activeModal.config.emails.length})
                                    </button>
                                    <div
                                      style={{
                                        backgroundColor: '#f4f1ea',
                                        border: '1px solid #71717a',
                                        padding: '6px 8px',
                                        fontSize: 12.5,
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
                                          fontSize: 12.5,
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
                                    <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 6, color: '#3f3f46' }}>
                                      MENSAGENS ({activeModal.config.emails.length}) — CLIQUE PARA ABRIR
                                    </div>
                                    <table
                                      style={{
                                        width: '100%',
                                        borderCollapse: 'collapse',
                                        backgroundColor: '#ffffff',
                                        fontSize: 12.5,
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
                                        {activeModal.config.emails.map((email, idx) => (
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
                                  <div style={{ fontWeight: 700, marginBottom: 6 }}>{sheet.title}</div>
                                  <table
                                    style={{
                                      width: '100%',
                                      borderCollapse: 'collapse',
                                      backgroundColor: '#ffffff',
                                      fontSize: 12.5,
                                    }}
                                  >
                                    <thead>
                                      <tr style={{ backgroundColor: '#a1a1aa', textAlign: 'left' }}>
                                        {sheet.columns.map((column) => (
                                          <th key={column} style={{ border: '1px solid #52525b', padding: 4 }}>
                                            {column}
                                          </th>
                                        ))}
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {sheet.rows.map((row) => (
                                        <tr key={row[0]}>
                                          {row.map((cell, idx) => (
                                            <td key={idx} style={{ border: '1px solid #52525b', padding: 4 }}>
                                              {cell}
                                            </td>
                                          ))}
                                        </tr>
                                      ))}
                                      <tr style={{ backgroundColor: '#fef2f2', fontWeight: 700 }}>
                                        <td colSpan={sheet.columns.length - 1} style={{ border: '1px solid #52525b', padding: 4 }}>
                                          TOTAL
                                        </td>
                                        <td style={{ border: '1px solid #52525b', padding: 4, color: '#991b1b' }}>
                                          {sheet.total}
                                        </td>
                                      </tr>
                                    </tbody>
                                  </table>
                                  <div style={{ marginTop: 8, fontSize: 12.5 }}>{sheet.footnote}</div>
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
                                  {activeModal.config.notes.map((line) => (
                                    <div key={line}>{line}</div>
                                  ))}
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
                                  { id: 'audit', label: `▦ ${sheet.filename}` },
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
                          <span style={{ fontWeight: 700, fontSize: 11 }}>{gameClock} • 19/10/2010</span>
                        </div>
                      </>
                    )}

          <div
            className="pp-scanlines"
            style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 5 }}
          />
        </div>
      </div>

      <button
        type="button"
        onClick={closeModal}
        className="pp-bevel-btn"
        style={{
          position: 'absolute',
          left: '50%',
          bottom: '4vh',
          transform: 'translateX(-50%)',
          padding: '10px 20px',
          fontSize: 13,
          fontWeight: 700,
          pointerEvents: 'auto',
        }}
      >
        LEVANTAR DA CADEIRA [ESC]
      </button>
    </div>
  );
}
