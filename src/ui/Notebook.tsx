import { useState, type FormEvent } from 'react';
import { useGameStore } from '../store/useGameStore';
import { CLUE_CATEGORY_META } from './clueCategories';

type PhoneApp = 'emails' | 'clues' | 'timeline' | 'infopol';

const PHONE_TABS: { id: PhoneApp; label: string }[] = [
  { id: 'emails', label: 'E-MAIL' },
  { id: 'clues', label: 'PISTAS' },
  { id: 'timeline', label: 'HORAS' },
  { id: 'infopol', label: 'INFOPOL' },
];

const T9_KEYS: { digit: string; sub: string }[] = [
  { digit: '1', sub: '.,!' },
  { digit: '2', sub: 'ABC' },
  { digit: '3', sub: 'DEF' },
  { digit: '4', sub: 'GHI' },
  { digit: '5', sub: 'JKL' },
  { digit: '6', sub: 'MNO' },
  { digit: '7', sub: 'PQRS' },
  { digit: '8', sub: 'TUV' },
  { digit: '9', sub: 'WXYZ' },
  { digit: '*', sub: 'CLR' },
  { digit: '0', sub: '+' },
  { digit: '#', sub: 'OK' },
];

function normalizePlate(value: string): string {
  return value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function Notebook() {
  const isNotebookOpen = useGameStore((s) => s.isNotebookOpen);
  const caseTitle = useGameStore((s) => s.caseTitle);
  const policeReport = useGameStore((s) => s.policeReport);
  const collectedClues = useGameStore((s) => s.collectedClues);
  const totalClues = useGameStore((s) => s.totalClues);
  const statements = useGameStore((s) => s.statements);
  const timeline = useGameStore((s) => s.timeline);
  const infopolRecords = useGameStore((s) => s.infopolRecords);
  const infopolQueries = useGameStore((s) => s.infopolQueries);
  const recordInfopolMatch = useGameStore((s) => s.recordInfopolMatch);
  const setNotebookOpen = useGameStore((s) => s.setNotebookOpen);

  const [activeApp, setActiveApp] = useState<PhoneApp>('emails');
  const [selectedEmailId, setSelectedEmailId] = useState<string | null>(null);
  const [readEmailIds, setReadEmailIds] = useState<Set<string>>(() => new Set());
  const [plateInput, setPlateInput] = useState('');
  const [searchedPlate, setSearchedPlate] = useState<string | null>(null);

  if (!isNotebookOpen) return null;

  const phoneEmails = [
    {
      id: 'bo_email',
      sender: 'plantao@2dp.pol.gov',
      subject: 'B.O. Nº 2010-0842 — Casa 14',
      subtitle: 'Plantão Policial • Ocorrência',
      time: '07:48',
      body: policeReport,
    },
    ...statements.map((stmt) => ({
      id: stmt.id,
      sender: stmt.author,
      subject: `Depoimento: ${stmt.author}`,
      subtitle: stmt.role,
      time: stmt.receivedAt,
      body: stmt.text,
    })),
  ];

  const selectedEmail =
    selectedEmailId !== null
      ? phoneEmails.find((e) => e.id === selectedEmailId) ?? null
      : null;

  const selectApp = (app: PhoneApp) => {
    setActiveApp(app);
    setSelectedEmailId(null);
  };

  const openEmail = (id: string) => {
    setSelectedEmailId(id);
    setReadEmailIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  const runInfopolQuery = (raw: string) => {
    const cleaned = raw.trim().toUpperCase();
    if (!cleaned) return;
    setSearchedPlate(cleaned);

    const matched = infopolRecords.find(
      (rec) => normalizePlate(rec.plate) === normalizePlate(cleaned)
    );
    if (matched) {
      recordInfopolMatch(matched.plate);
    }
  };

  const handleInfopolSearch = (event: FormEvent) => {
    event.preventDefault();
    runInfopolQuery(plateInput);
  };

  const cycleTab = (direction: -1 | 1) => {
    const idx = PHONE_TABS.findIndex((t) => t.id === activeApp);
    const nextIdx = (idx + direction + PHONE_TABS.length) % PHONE_TABS.length;
    selectApp(PHONE_TABS[nextIdx].id);
  };

  const handlePhysicalKey = (digit: string) => {
    if (activeApp !== 'infopol') return;
    if (digit === '*') {
      setPlateInput('');
      return;
    }
    if (digit === '#') {
      runInfopolQuery(plateInput);
      return;
    }
    setPlateInput((prev) => (prev.length < 10 ? prev + digit : prev));
  };

  const activeQuery = searchedPlate ?? infopolQueries[infopolQueries.length - 1] ?? null;
  const matchedRecord = activeQuery
    ? infopolRecords.find(
        (rec) => normalizePlate(rec.plate) === normalizePlate(activeQuery)
      ) ?? null
    : null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 30,
        background: 'rgba(6, 8, 6, 0.78)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 12,
        pointerEvents: 'auto',
      }}
      onClick={() => setNotebookOpen(false)}
    >
      {/* 2010 Handheld Physical Phone Silhouette */}
      <div
        style={{
          width: '100%',
          maxWidth: 410,
          maxHeight: '94vh',
          backgroundColor: '#232623',
          border: '4px solid #4e534b',
          borderRadius: 28,
          padding: '12px 16px 14px',
          boxShadow:
            'inset 3px 3px 0 #3f433c, inset -3px -3px 0 #111310, 0 24px 60px rgba(0,0,0,0.88)',
          display: 'flex',
          flexDirection: 'column',
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
          color: '#e6e2d3',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Earpiece Speaker & Brand Mark */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 5,
            marginBottom: 8,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                backgroundColor: '#0e100d',
                border: '1px solid #494e45',
              }}
            />
            <span
              style={{
                width: 58,
                height: 5,
                borderRadius: 4,
                backgroundColor: '#0e100d',
                border: '1px solid #494e45',
              }}
            />
            <span
              style={{
                width: 5,
                height: 5,
                borderRadius: '50%',
                backgroundColor: '#38bdf8',
              }}
            />
          </div>
          <span
            style={{
              fontSize: 9.5,
              fontWeight: 700,
              letterSpacing: '0.16em',
              color: '#9ca3af',
            }}
          >
            NOK-TAC E71
          </span>
        </div>

        {/* Recessed Compact LCD Screen ("Telinha") */}
        <div
          style={{
            height: 350,
            backgroundColor: '#121814',
            border: '4px solid #0c0e0c',
            boxShadow: 'inset 0 0 12px rgba(0,0,0,0.75)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          {/* Status Bar */}
          <div
            style={{
              backgroundColor: '#0a0e0b',
              borderBottom: '1px solid #263029',
              padding: '4px 8px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: 10,
              color: '#cbd5e1',
              flexShrink: 0,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <span style={{ display: 'inline-flex', alignItems: 'flex-end', gap: 1.5, height: 9 }}>
                <span style={{ width: 2, height: 3, backgroundColor: '#4ade80' }} />
                <span style={{ width: 2, height: 5, backgroundColor: '#4ade80' }} />
                <span style={{ width: 2, height: 7, backgroundColor: '#4ade80' }} />
                <span style={{ width: 2, height: 9, backgroundColor: '#4ade80' }} />
              </span>
              <span style={{ color: '#7dd3fc', fontWeight: 700 }}>3G</span>
            </div>

            <span style={{ fontWeight: 700, color: '#f8fafc' }}>08:14</span>

            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span>86%</span>
              <span
                style={{
                  width: 16,
                  height: 8,
                  border: '1px solid #94a3b8',
                  padding: 1,
                  display: 'inline-flex',
                }}
              >
                <span style={{ width: '85%', height: '100%', backgroundColor: '#4ade80' }} />
              </span>
            </div>
          </div>

          {/* Case Strip */}
          <div
            style={{
              padding: '5px 8px',
              backgroundColor: '#1a211c',
              borderBottom: '1px solid #2c362f',
              fontSize: 10.5,
              fontWeight: 700,
              color: '#fef08a',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              flexShrink: 0,
            }}
          >
            {caseTitle}
          </div>

          {/* Menu Tabs inside LCD */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: 3,
              padding: 5,
              backgroundColor: '#0e1310',
              borderBottom: '2px solid #2a332d',
              flexShrink: 0,
            }}
          >
            {PHONE_TABS.map((tab) => {
              const active = activeApp === tab.id;
              const badge =
                tab.id === 'clues'
                  ? ` ${collectedClues.length}/${totalClues}`
                  : tab.id === 'timeline'
                    ? ` ${timeline.length}`
                    : '';
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => selectApp(tab.id)}
                  style={{
                    padding: '5px 2px',
                    fontSize: 9.5,
                    fontWeight: 700,
                    fontFamily: 'monospace',
                    cursor: 'pointer',
                    border: '1px solid',
                    borderColor: active ? '#d9b44a' : '#2b342e',
                    backgroundColor: active ? '#32382b' : '#161c18',
                    color: active ? '#fef08a' : '#94a3b8',
                  }}
                >
                  {tab.label}
                  {badge}
                </button>
              );
            })}
          </div>

          {/* Scrollable LCD Body */}
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: 9,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            {activeApp === 'emails' &&
              (selectedEmail ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => setSelectedEmailId(null)}
                    className="pp-bevel-btn"
                    style={{
                      alignSelf: 'flex-start',
                      padding: '4px 9px',
                      fontSize: 10.5,
                      fontWeight: 700,
                    }}
                  >
                    ← Voltar à Caixa ({phoneEmails.length})
                  </button>

                  <div
                    style={{
                      padding: 10,
                      backgroundColor: '#1b201d',
                      border: '1px solid #495247',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 6,
                        fontSize: 10,
                        color: '#7dd3fc',
                      }}
                    >
                      <span>DE: {selectedEmail.sender}</span>
                      <span>{selectedEmail.time}</span>
                    </div>
                    <div style={{ fontSize: 10.5, color: '#94a3b8' }}>
                      {selectedEmail.subtitle}
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 700,
                        color: '#fef08a',
                        paddingBottom: 6,
                        borderBottom: '1px solid #2e3630',
                      }}
                    >
                      {selectedEmail.subject}
                    </div>
                    <p
                      style={{
                        margin: 0,
                        fontSize: 11.5,
                        lineHeight: 1.5,
                        color: '#e2e8f0',
                      }}
                    >
                      {selectedEmail.body}
                    </p>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <div style={{ fontSize: 9.5, color: '#94a3b8', marginBottom: 2 }}>
                    CAIXA DE ENTRADA — TOQUE PARA LER ({phoneEmails.length})
                  </div>
                  {phoneEmails.map((mail) => {
                    const isRead = readEmailIds.has(mail.id);
                    return (
                      <button
                        key={mail.id}
                        type="button"
                        onClick={() => openEmail(mail.id)}
                        style={{
                          textAlign: 'left',
                          width: '100%',
                          padding: '7px 8px',
                          backgroundColor: isRead ? '#161b18' : '#20261f',
                          border: '1px solid',
                          borderColor: isRead ? '#2a322c' : '#5c5330',
                          cursor: 'pointer',
                          fontFamily: 'monospace',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 3,
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 6,
                            fontSize: 10,
                          }}
                        >
                          <span style={{ color: isRead ? '#94a3b8' : '#fef08a', fontWeight: 700 }}>
                            {isRead ? '○' : '●'} {mail.sender}
                          </span>
                          <span style={{ color: '#7dd3fc', fontSize: 9.5 }}>{mail.time}</span>
                        </div>
                        <div
                          style={{
                            fontSize: 11,
                            fontWeight: isRead ? 400 : 700,
                            color: isRead ? '#cbd5e1' : '#f8fafc',
                          }}
                        >
                          {mail.subject}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ))}

            {activeApp === 'clues' &&
              (collectedClues.length === 0 ? (
                <div
                  style={{
                    padding: 16,
                    textAlign: 'center',
                    color: '#94a3b8',
                    fontSize: 11.5,
                    border: '1px dashed #3f443a',
                  }}
                >
                  Nenhuma evidência registrada. Examine objetos com <strong>[E]</strong>.
                </div>
              ) : (
                collectedClues.map((clue) => {
                  const meta = CLUE_CATEGORY_META[clue.category];
                  return (
                    <div
                      key={clue.id}
                      style={{
                        padding: 8,
                        backgroundColor: '#191e1a',
                        border: '1px solid #2e3630',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 6,
                          marginBottom: 4,
                        }}
                      >
                        <strong style={{ fontSize: 11.5, color: '#f8fafc' }}>
                          {clue.title}
                        </strong>
                        <span
                          style={{
                            fontSize: 9,
                            fontWeight: 700,
                            padding: '1px 5px',
                            border: `1px solid ${meta.color}`,
                            background: meta.bg,
                            color: meta.color,
                            flexShrink: 0,
                          }}
                        >
                          {meta.label}
                        </span>
                      </div>
                      <p style={{ margin: 0, fontSize: 11, lineHeight: 1.42, color: '#cbd5e1' }}>
                        {clue.description}
                      </p>
                    </div>
                  );
                })
              ))}

            {activeApp === 'timeline' &&
              timeline.map((item) => (
                <div
                  key={item.id}
                  style={{
                    padding: '7px 8px',
                    backgroundColor: '#191e1a',
                    border: '1px solid #2b4534',
                    display: 'flex',
                    gap: 8,
                    alignItems: 'flex-start',
                  }}
                >
                  <span
                    style={{
                      fontSize: 10.5,
                      fontWeight: 700,
                      color: '#4ade80',
                      flexShrink: 0,
                      minWidth: 78,
                    }}
                  >
                    {item.time}
                  </span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 11, lineHeight: 1.4, color: '#e2e8f0' }}>
                      {item.description}
                    </div>
                    <div style={{ marginTop: 2, fontSize: 9.5, color: '#64748b' }}>
                      {item.source}
                    </div>
                  </div>
                </div>
              ))}

            {activeApp === 'infopol' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div
                  style={{
                    padding: 7,
                    backgroundColor: '#13202a',
                    border: '1px solid #2b4a61',
                    fontSize: 10.5,
                    color: '#bae6fd',
                  }}
                >
                  INFOPOL MÓVEL — Consulta de placas veiculares
                </div>

                <form onSubmit={handleInfopolSearch} style={{ display: 'flex', gap: 6 }}>
                  <input
                    type="text"
                    value={plateInput}
                    onChange={(e) => setPlateInput(e.target.value.toUpperCase())}
                    placeholder="Ex: BRA-4E29"
                    maxLength={10}
                    style={{
                      flex: 1,
                      padding: '6px 8px',
                      backgroundColor: '#090d0b',
                      border: '2px solid #38bdf8',
                      color: '#e0f2fe',
                      fontSize: 12.5,
                      fontWeight: 700,
                      fontFamily: 'monospace',
                      letterSpacing: '0.08em',
                      outline: 'none',
                    }}
                  />
                  <button
                    type="submit"
                    className="pp-bevel-btn"
                    style={{
                      padding: '6px 10px',
                      fontSize: 10.5,
                      fontWeight: 700,
                      backgroundColor: '#1e4a63',
                    }}
                  >
                    BUSCAR
                  </button>
                </form>

                {activeQuery && matchedRecord && (
                  <div
                    style={{
                      padding: 9,
                      backgroundColor: '#18241d',
                      border: '1px solid #4ade80',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: '#4ade80' }}>
                      ✓ PLACA: {matchedRecord.plate}
                    </div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#f8fafc' }}>
                      Proprietário: {matchedRecord.owner}
                    </div>
                    <div style={{ fontSize: 11, color: '#cbd5e1' }}>
                      Veículo: {matchedRecord.vehicle}
                    </div>
                    <div style={{ fontSize: 11, color: '#cbd5e1' }}>
                      Situação: {matchedRecord.status}
                    </div>
                    <div style={{ fontSize: 10.5, color: '#fde047' }}>
                      {matchedRecord.notes}
                    </div>
                  </div>
                )}

                {activeQuery && !matchedRecord && (
                  <div
                    style={{
                      padding: 9,
                      backgroundColor: '#291818',
                      border: '1px solid #f87171',
                      fontSize: 11,
                      color: '#fecaca',
                    }}
                  >
                    Sem registro para <strong>{activeQuery}</strong>.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Physical Phone Keypad Deck */}
        <div
          style={{
            marginTop: 10,
            backgroundColor: '#181a18',
            border: '2px solid #0e100d',
            borderRadius: 14,
            padding: '10px 10px 8px',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          {/* Navigation Row: Softkey L + Call | D-Pad | Hangup + Softkey R */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
            }}
          >
            {/* Left Softkey + Green Call */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5, width: 82 }}>
              <button
                type="button"
                onClick={() => selectApp('emails')}
                className="pp-bevel-btn"
                style={{ padding: '4px 0', fontSize: 9.5, fontWeight: 700 }}
              >
                E-MAIL
              </button>
              <button
                type="button"
                onClick={() => cycleTab(1)}
                className="pp-bevel-btn"
                style={{
                  padding: '4px 0',
                  fontSize: 11,
                  fontWeight: 700,
                  backgroundColor: '#1e462a',
                  color: '#86efac',
                }}
              >
                ✆ MENU
              </button>
            </div>

            {/* Center 4-way D-Pad */}
            <div
              style={{
                width: 82,
                height: 54,
                backgroundColor: '#2a2e29',
                border: '2px solid #111310',
                borderRadius: 10,
                display: 'grid',
                gridTemplateColumns: '1fr 1fr 1fr',
                gridTemplateRows: '1fr 1fr 1fr',
                padding: 3,
                gap: 2,
              }}
            >
              <span />
              <button
                type="button"
                onClick={() => cycleTab(-1)}
                style={{
                  background: '#3b4039',
                  border: 'none',
                  color: '#cbd5e1',
                  fontSize: 8,
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                ▲
              </button>
              <span />
              <button
                type="button"
                onClick={() => cycleTab(-1)}
                title="Aba anterior"
                style={{
                  background: '#3b4039',
                  border: 'none',
                  color: '#fef08a',
                  fontSize: 9,
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                ◀
              </button>
              <button
                type="button"
                onClick={() => cycleTab(1)}
                title="Próxima aba"
                style={{
                  background: '#4e544b',
                  border: '1px solid #141612',
                  color: '#f8fafc',
                  fontSize: 8.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                OK
              </button>
              <button
                type="button"
                onClick={() => cycleTab(1)}
                title="Próxima aba"
                style={{
                  background: '#3b4039',
                  border: 'none',
                  color: '#fef08a',
                  fontSize: 9,
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                ▶
              </button>
              <span />
              <button
                type="button"
                onClick={() => cycleTab(1)}
                style={{
                  background: '#3b4039',
                  border: 'none',
                  color: '#cbd5e1',
                  fontSize: 8,
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                ▼
              </button>
              <span />
            </div>

            {/* Right Softkey + Red Close */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5, width: 82 }}>
              <button
                type="button"
                onClick={() => selectApp('infopol')}
                className="pp-bevel-btn"
                style={{ padding: '4px 0', fontSize: 9.5, fontWeight: 700 }}
              >
                INFOPOL
              </button>
              <button
                type="button"
                onClick={() => setNotebookOpen(false)}
                className="pp-bevel-btn"
                style={{
                  padding: '4px 0',
                  fontSize: 10.5,
                  fontWeight: 700,
                  backgroundColor: '#5c2121',
                  color: '#fecaca',
                }}
              >
                ✕ GUARDAR
              </button>
            </div>
          </div>

          {/* 3x4 Physical T9 Numeric Keypad */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 5,
            }}
          >
            {T9_KEYS.map((key) => (
              <button
                key={key.digit}
                type="button"
                onClick={() => handlePhysicalKey(key.digit)}
                className="pp-bevel-btn"
                style={{
                  padding: '4px 6px',
                  borderRadius: 6,
                  display: 'flex',
                  alignItems: 'baseline',
                  justifyContent: 'center',
                  gap: 5,
                  backgroundColor: '#2d312c',
                }}
              >
                <span style={{ fontSize: 13, fontWeight: 700, color: '#f8fafc' }}>
                  {key.digit}
                </span>
                <span style={{ fontSize: 8, color: '#9ca3af', letterSpacing: '0.04em' }}>
                  {key.sub}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
