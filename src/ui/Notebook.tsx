import { useRef, useState, type FormEvent } from 'react';
import type { InfopolRecord } from '../game/caseTypes';
import { selectGameClock, useGameStore } from '../store/useGameStore';

type PhoneScreen = 'home' | 'sms' | 'emails' | 'contacts' | 'call';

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

/** Mesmo id da pista coletada: o quadro não fixa a consulta duas vezes. */
const getPlateSourceId = (record: InfopolRecord) => record.clue?.id ?? `infopol_${record.plate}`;

export function Notebook() {
  const isNotebookOpen = useGameStore((s) => s.isNotebookOpen);
  const isBoardOpen = useGameStore((s) => s.isBoardOpen);
  const caseTitle = useGameStore((s) => s.caseTitle);
  const phoneEmails = useGameStore((s) => s.phoneEmails);
  const phoneSms = useGameStore((s) => s.phoneSms);
  const boardCards = useGameStore((s) => s.boardCards);
  const mapWaypoint = useGameStore((s) => s.mapWaypoint);
  const setMapWaypoint = useGameStore((s) => s.setMapWaypoint);
  const markPhoneEmailRead = useGameStore((s) => s.markPhoneEmailRead);
  const markSmsRead = useGameStore((s) => s.markSmsRead);
  const lookupInfopolPlate = useGameStore((s) => s.lookupInfopolPlate);
  const addBoardCard = useGameStore((s) => s.addBoardCard);
  const openEmailAttachment = useGameStore((s) => s.openEmailAttachment);
  const gameClock = useGameStore(selectGameClock);
  const setNotebookOpen = useGameStore((s) => s.setNotebookOpen);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [screen, setScreen] = useState<PhoneScreen>('home');
  const [selectedEmailId, setSelectedEmailId] = useState<string | null>(null);
  const [selectedAttachmentId, setSelectedAttachmentId] = useState<string | null>(null);
  const [plateInput, setPlateInput] = useState('');
  const [callResult, setCallResult] = useState<{
    queriedPlate: string;
    record: InfopolRecord | null;
  } | null>(null);

  if (!isNotebookOpen) return null;

  const unreadCount = phoneEmails.filter((m) => !m.isRead).length;
  const unreadSmsCount = phoneSms.filter((m) => !m.isRead).length;
  const selectedEmail =
    selectedEmailId !== null
      ? phoneEmails.find((e) => e.id === selectedEmailId) ?? null
      : null;
  const selectedAttachment =
    selectedEmail && selectedAttachmentId
      ? selectedEmail.attachments?.find((a) => a.id === selectedAttachmentId) ?? null
      : null;

  const openEmailDetail = (id: string) => {
    setSelectedEmailId(id);
    setSelectedAttachmentId(null);
    markPhoneEmailRead(id);
  };

  const goHome = () => {
    setScreen('home');
    setSelectedEmailId(null);
    setSelectedAttachmentId(null);
    setCallResult(null);
  };

  const submitPlateToCall = (raw: string) => {
    const cleaned = raw.trim().toUpperCase();
    if (!cleaned) return;
    const record = lookupInfopolPlate(cleaned);
    setCallResult({ queriedPlate: cleaned, record });
  };

  const handleCallSubmit = (event: FormEvent) => {
    event.preventDefault();
    submitPlateToCall(plateInput);
  };

  const handlePhysicalKey = (digit: string) => {
    if (screen !== 'call') return;
    if (digit === '*') {
      setPlateInput('');
      setCallResult(null);
      return;
    }
    if (digit === '#') {
      submitPlateToCall(plateInput);
      return;
    }
    setPlateInput((prev) => (prev.length < 10 ? prev + digit : prev));
  };

  const handleSendPlateToBoard = (record: InfopolRecord) => {
    const sourceId = getPlateSourceId(record);
    if (boardCards.some((c) => c.sourceId === sourceId)) return;
    const idx = boardCards.length;
    addBoardCard({
      id: `pin_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sourceId,
      kind: 'clue',
      title: `Placa ${record.plate} — ${record.owner}`,
      body: `${record.vehicle}\n${record.status}\n${record.notes}`,
      color: 'cream',
      x: 80 + (idx % 4) * 230,
      y: 80 + Math.floor(idx / 4) * 220,
    });
  };

  const isMatchedRecordPinned = callResult?.record
    ? boardCards.some((c) => c.sourceId === getPlateSourceId(callResult.record!))
    : false;

  const scrollScreen = (deltaY: number) => {
    scrollRef.current?.scrollBy({ top: deltaY, behavior: 'smooth' });
  };

  const phoneBody = (
      <div
        style={{
          width: isBoardOpen ? 390 : '100%',
          maxWidth: isBoardOpen ? 390 : 480,
          maxHeight: isBoardOpen ? '90vh' : '95vh',
          backgroundColor: '#232623',
          border: '4px solid #4e534b',
          borderRadius: 30,
          padding: '12px 18px 14px',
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
                width: 68,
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
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: '0.16em',
              color: '#9ca3af',
            }}
          >
            NOK-TAC E71
          </span>
        </div>

        {/* Recessed LCD Screen */}
        <div
          style={{
            height: isBoardOpen ? 360 : 420,
            backgroundColor: '#121814',
            border: '4px solid #0c0e0c',
            boxShadow: 'inset 0 0 14px rgba(0,0,0,0.75)',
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
              padding: '5px 10px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: 10.5,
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

            <span style={{ fontWeight: 700, color: '#f8fafc' }}>{gameClock}</span>

            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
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

          {/* App Subheader */}
          <div
            style={{
              padding: '6px 10px',
              backgroundColor: '#1a211c',
              borderBottom: '1px solid #2c362f',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              flexShrink: 0,
            }}
          >
            {screen === 'home' ? (
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: '#fef08a',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {caseTitle || 'Menu Principal'}
              </span>
            ) : (
              <>
                <button
                  type="button"
                  onClick={goHome}
                  className="pp-bevel-btn"
                  style={{ padding: '2px 7px', fontSize: 10, fontWeight: 700 }}
                >
                  ← Menu
                </button>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#fef08a' }}>
                  {screen === 'sms' && 'MENSAGENS (SMS)'}
                  {screen === 'emails' &&
                    (selectedAttachment ? selectedAttachment.filename : 'CAIXA DE E-MAIL')}
                  {screen === 'contacts' && 'CONTATOS'}
                  {screen === 'call' && 'CHAMADA ATIVA'}
                </span>
              </>
            )}
          </div>

          {/* Scrollable LCD Body */}
          <div
            ref={scrollRef}
            className="pp-phone-scroll"
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: 12,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            {/* HOME: 2010 App Icon Grid */}
            {screen === 'home' && (
              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  padding: '10px 6px',
                }}
              >
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    gap: 16,
                    marginTop: 12,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setScreen('sms');
                      for (const msg of phoneSms) {
                        if (!msg.isRead) markSmsRead(msg.id);
                      }
                    }}
                    style={{
                      position: 'relative',
                      backgroundColor: '#1b231d',
                      border: '2px solid #3c473e',
                      borderRadius: 10,
                      padding: '18px 10px 14px',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 10,
                      fontFamily: 'monospace',
                      color: '#f8fafc',
                    }}
                  >
                    {unreadSmsCount > 0 && (
                      <span
                        style={{
                          position: 'absolute',
                          top: 8,
                          right: 8,
                          backgroundColor: '#dc2626',
                          color: '#ffffff',
                          border: '1px solid #fecaca',
                          borderRadius: 999,
                          padding: '1px 7px',
                          fontSize: 10.5,
                          fontWeight: 700,
                        }}
                      >
                        {unreadSmsCount}
                      </span>
                    )}
                    <svg viewBox="0 0 48 36" width="52" height="40" shapeRendering="crispEdges">
                      <rect x="4" y="4" width="40" height="24" fill="#d8f0dc" />
                      <rect x="4" y="28" width="12" height="6" fill="#d8f0dc" />
                      <rect x="4" y="4" width="40" height="2" fill="#4b6b52" />
                      <rect x="4" y="26" width="40" height="2" fill="#4b6b52" />
                      <rect x="10" y="12" width="28" height="3" fill="#4b6b52" />
                      <rect x="10" y="18" width="20" height="3" fill="#4b6b52" />
                    </svg>
                    <span style={{ fontSize: 12.5, fontWeight: 700, color: '#86efac' }}>
                      SMS
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setScreen('emails');
                      setSelectedEmailId(null);
                      setSelectedAttachmentId(null);
                    }}
                    style={{
                      position: 'relative',
                      backgroundColor: '#1b231d',
                      border: '2px solid #3c473e',
                      borderRadius: 10,
                      padding: '18px 10px 14px',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 10,
                      fontFamily: 'monospace',
                      color: '#f8fafc',
                    }}
                  >
                    {unreadCount > 0 && (
                      <span
                        style={{
                          position: 'absolute',
                          top: 8,
                          right: 8,
                          backgroundColor: '#dc2626',
                          color: '#ffffff',
                          border: '1px solid #fecaca',
                          borderRadius: 999,
                          padding: '1px 7px',
                          fontSize: 10.5,
                          fontWeight: 700,
                        }}
                      >
                        {unreadCount}
                      </span>
                    )}
                    <svg viewBox="0 0 48 36" width="52" height="40" shapeRendering="crispEdges">
                      <rect x="2" y="2" width="44" height="32" fill="#e8dfc3" />
                      <rect x="4" y="4" width="40" height="28" fill="#f5eed8" />
                      <polygon points="4,4 24,20 44,4" fill="#d4c7a1" />
                      <rect x="2" y="2" width="44" height="2" fill="#7c7358" />
                      <rect x="2" y="32" width="44" height="2" fill="#7c7358" />
                      <rect x="2" y="2" width="2" height="32" fill="#7c7358" />
                      <rect x="44" y="2" width="2" height="32" fill="#7c7358" />
                    </svg>
                    <span style={{ fontSize: 12.5, fontWeight: 700, color: '#fef08a' }}>
                      E-mail
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setScreen('contacts')}
                    style={{
                      backgroundColor: '#1b231d',
                      border: '2px solid #3c473e',
                      borderRadius: 10,
                      padding: '18px 10px 14px',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 10,
                      fontFamily: 'monospace',
                      color: '#f8fafc',
                    }}
                  >
                    <svg viewBox="0 0 48 40" width="52" height="40" shapeRendering="crispEdges">
                      <rect x="8" y="2" width="32" height="36" fill="#2b4a61" />
                      <rect x="12" y="5" width="26" height="30" fill="#38bdf8" opacity="0.28" />
                      <rect x="19" y="10" width="12" height="10" fill="#e8dfc3" />
                      <rect x="15" y="22" width="20" height="10" fill="#e8dfc3" />
                      <rect x="5" y="8" width="4" height="5" fill="#d9b44a" />
                      <rect x="5" y="17" width="4" height="5" fill="#d9b44a" />
                      <rect x="5" y="26" width="4" height="5" fill="#d9b44a" />
                    </svg>
                    <span style={{ fontSize: 12.5, fontWeight: 700, color: '#bae6fd' }}>
                      Contatos
                    </span>
                  </button>
                </div>

                <div
                  style={{
                    padding: '9px 10px',
                    backgroundColor: '#171d18',
                    border: '1px solid #2b342d',
                    fontSize: 11,
                    color: '#94a3b8',
                    textAlign: 'center',
                    lineHeight: 1.45,
                  }}
                >
                  {unreadSmsCount > 0 || unreadCount > 0
                    ? `${unreadSmsCount} SMS · ${unreadCount} e-mail(s) não lido(s).`
                    : 'Todas as mensagens foram lidas.'}
                </div>
              </div>
            )}

            {/* SMS APP: Dispatch & Case Messages */}
            {screen === 'sms' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {phoneSms.length === 0 ? (
                  <div
                    style={{
                      padding: 14,
                      backgroundColor: '#171d18',
                      border: '1px solid #2b342d',
                      fontSize: 11.5,
                      color: '#94a3b8',
                      textAlign: 'center',
                    }}
                  >
                    Nenhuma mensagem recebida.
                  </div>
                ) : (
                  phoneSms.map((msg) => {
                    const isMission = msg.kind === 'mission';
                    const isTracked = Boolean(
                      msg.waypoint &&
                        mapWaypoint &&
                        mapWaypoint.x === msg.waypoint.x &&
                        mapWaypoint.z === msg.waypoint.z
                    );
                    return (
                      <div
                        key={msg.id}
                        style={{
                          backgroundColor: isMission ? '#241811' : '#172219',
                          border: isMission ? '1.5px solid #f97316' : '1.5px solid #4ade80',
                          borderRadius: 6,
                          padding: 11,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 7,
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 6,
                            fontSize: 10.5,
                            color: isMission ? '#fb923c' : '#86efac',
                            fontWeight: 700,
                          }}
                        >
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            <span>{msg.sender}</span>
                            {isMission && (
                              <span
                                style={{
                                  fontSize: 9,
                                  padding: '1px 5px',
                                  borderRadius: 3,
                                  backgroundColor: '#7c2d12',
                                  color: '#fed7aa',
                                  border: '1px solid #f97316',
                                }}
                              >
                                MISSÃO
                              </span>
                            )}
                          </span>
                          <span>{msg.time}</span>
                        </div>

                        <div
                          style={{
                            backgroundColor: isMission ? '#1a110b' : '#0f1712',
                            border: isMission ? '1px solid #7c2d12' : '1px solid #36533e',
                            padding: '6px 8px',
                            fontSize: 11,
                            lineHeight: 1.4,
                          }}
                        >
                          <div style={{ fontSize: 9.5, color: '#d9b44a', fontWeight: 700, marginBottom: 2 }}>
                            ENDEREÇO
                          </div>
                          <div style={{ color: '#fef08a', fontWeight: 700 }}>{msg.address}</div>
                        </div>

                        <div style={{ fontSize: 11.5, lineHeight: 1.5, color: '#e6e2d3' }}>
                          {msg.body}
                        </div>

                        {msg.waypoint && (
                          <button
                            type="button"
                            disabled={isTracked}
                            onClick={() => setMapWaypoint(msg.waypoint!)}
                            className="pp-bevel-btn"
                            style={{
                              marginTop: 2,
                              alignSelf: 'flex-start',
                              padding: '6px 11px',
                              fontSize: 11,
                              fontWeight: 700,
                              backgroundColor: isTracked ? '#28362c' : '#7c2d12',
                              color: isTracked ? '#86efac' : '#fed7aa',
                              borderColor: isTracked ? '#4ade80' : '#f97316',
                              cursor: isTracked ? 'default' : 'pointer',
                            }}
                          >
                            {isTracked ? '✓ Rastreando no mapa' : '📍 Rastrear missão'}
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* EMAILS APP: Inbox -> Email Detail -> .doc Attachment Viewer */}
            {screen === 'emails' &&
              (selectedAttachment ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                  <button
                    type="button"
                    onClick={() => setSelectedAttachmentId(null)}
                    className="pp-bevel-btn"
                    style={{
                      alignSelf: 'flex-start',
                      padding: '4px 10px',
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  >
                    ← Voltar ao E-mail
                  </button>

                  {/* Cream Paper .doc Viewer */}
                  <div
                    style={{
                      backgroundColor: '#efe8d2',
                      color: '#1c1a13',
                      border: '2px solid #8c8369',
                      padding: 12,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                    }}
                  >
                    <div
                      style={{
                        borderBottom: '2px solid #7c7358',
                        paddingBottom: 6,
                      }}
                    >
                      <div style={{ fontSize: 10, fontWeight: 700, color: '#5c5441' }}>
                        DOCUMENTO ANEXO • {selectedAttachment.filename}
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 700, marginTop: 2 }}>
                        {selectedAttachment.title}
                      </div>
                    </div>

                    {selectedAttachment.sections.map((sec, idx) => (
                      <div
                        key={idx}
                        style={{
                          paddingBottom:
                            idx < selectedAttachment.sections.length - 1 ? 10 : 0,
                          borderBottom:
                            idx < selectedAttachment.sections.length - 1
                              ? '1px dashed #9c9276'
                              : 'none',
                        }}
                      >
                        <div style={{ fontSize: 12, fontWeight: 700, color: '#14120d' }}>
                          {sec.heading}
                        </div>
                        {sec.subheading && (
                          <div style={{ fontSize: 10.5, color: '#5c5441', marginBottom: 4 }}>
                            {sec.subheading}
                          </div>
                        )}
                        <p
                          style={{
                            margin: 0,
                            fontSize: 11.5,
                            lineHeight: 1.5,
                            color: '#2b261c',
                            whiteSpace: 'pre-line',
                          }}
                        >
                          {sec.body}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : selectedEmail ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedEmailId(null);
                      setSelectedAttachmentId(null);
                    }}
                    className="pp-bevel-btn"
                    style={{
                      alignSelf: 'flex-start',
                      padding: '4px 10px',
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  >
                    ← Voltar à Caixa ({phoneEmails.length})
                  </button>

                  <div
                    style={{
                      padding: 12,
                      backgroundColor: '#1b201d',
                      border: '1px solid #495247',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 6,
                        fontSize: 10.5,
                        color: '#7dd3fc',
                      }}
                    >
                      <span>DE: {selectedEmail.sender}</span>
                      <span>{selectedEmail.time}</span>
                    </div>
                    <div style={{ fontSize: 11, color: '#94a3b8' }}>
                      {selectedEmail.subtitle}
                    </div>
                    <div
                      style={{
                        fontSize: 12.5,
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
                        fontSize: 12,
                        lineHeight: 1.55,
                        color: '#e2e8f0',
                      }}
                    >
                      {selectedEmail.body}
                    </p>

                    {selectedEmail.attachments && selectedEmail.attachments.length > 0 && (
                      <div
                        style={{
                          marginTop: 6,
                          paddingTop: 8,
                          borderTop: '1px dashed #3a443b',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 6,
                        }}
                      >
                        <div style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8' }}>
                          ANEXOS ({selectedEmail.attachments.length}) — TOQUE PARA ABRIR:
                        </div>
                        {selectedEmail.attachments.map((att) => (
                          <button
                            key={att.id}
                            type="button"
                            onClick={() => {
                              setSelectedAttachmentId(att.id);
                              openEmailAttachment(att);
                            }}
                            className="pp-bevel-btn"
                            style={{
                              textAlign: 'left',
                              padding: '7px 10px',
                              fontSize: 11.5,
                              fontWeight: 700,
                              color: '#fef08a',
                              backgroundColor: '#2a3027',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                            }}
                          >
                            <span>📄 {att.filename}</span>
                            <span style={{ fontSize: 10, color: '#7dd3fc' }}>ABRIR ›</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ fontSize: 10, color: '#94a3b8', marginBottom: 2 }}>
                    CAIXA DE ENTRADA — TOQUE PARA LER ({phoneEmails.length})
                  </div>
                  {phoneEmails.map((mail) => (
                    <button
                      key={mail.id}
                      type="button"
                      onClick={() => openEmailDetail(mail.id)}
                      style={{
                        textAlign: 'left',
                        width: '100%',
                        padding: '8px 10px',
                        backgroundColor: mail.isRead ? '#161b18' : '#20261f',
                        border: '1px solid',
                        borderColor: mail.isRead ? '#2a322c' : '#5c5330',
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
                          fontSize: 10.5,
                        }}
                      >
                        <span
                          style={{
                            color: mail.isRead ? '#94a3b8' : '#fef08a',
                            fontWeight: 700,
                          }}
                        >
                          {mail.isRead ? '○' : '●'} {mail.sender}
                        </span>
                        <span style={{ color: '#7dd3fc', fontSize: 10 }}>{mail.time}</span>
                      </div>
                      <div
                        style={{
                          fontSize: 11.5,
                          fontWeight: mail.isRead ? 400 : 700,
                          color: mail.isRead ? '#cbd5e1' : '#f8fafc',
                        }}
                      >
                        {mail.attachments?.length ? '📎 ' : ''}
                        {mail.subject}
                      </div>
                    </button>
                  ))}
                </div>
              ))}

            {/* CONTACTS APP */}
            {screen === 'contacts' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 10, color: '#94a3b8' }}>
                  CONTATOS DA DELEGACIA
                </div>

                <div
                  style={{
                    padding: 12,
                    backgroundColor: '#192228',
                    border: '1px solid #355269',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#bae6fd' }}>
                      Central INFOPOL
                    </div>
                    <div style={{ fontSize: 10.5, color: '#94a3b8', marginTop: 2 }}>
                      2ª DP • Consulta de Placas (Ramal 1904)
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setScreen('call');
                      setCallResult(null);
                    }}
                    className="pp-bevel-btn"
                    style={{
                      padding: '6px 12px',
                      fontSize: 11.5,
                      fontWeight: 700,
                      backgroundColor: '#1e462a',
                      color: '#86efac',
                      flexShrink: 0,
                    }}
                  >
                    📞 Ligar
                  </button>
                </div>
              </div>
            )}

            {/* ACTIVE CALL TO CENTRAL INFOPOL (shows result on screen + Send to Board) */}
            {screen === 'call' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div
                  style={{
                    padding: 10,
                    backgroundColor: '#14221a',
                    border: '2px solid #2e6b43',
                    textAlign: 'center',
                  }}
                >
                  <div
                    className="pp-blink"
                    style={{ fontSize: 10, fontWeight: 700, color: '#4ade80' }}
                  >
                    ● CHAMADA CONECTADA
                  </div>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: '#f8fafc', marginTop: 3 }}>
                    Central INFOPOL — 2ª DP
                  </div>
                  <div style={{ fontSize: 10.5, color: '#cbd5e1', marginTop: 3 }}>
                    “Atendente na linha. Qual placa deseja puxar?”
                  </div>
                </div>

                <form onSubmit={handleCallSubmit} style={{ display: 'flex', gap: 6 }}>
                  <input
                    type="text"
                    autoFocus
                    value={plateInput}
                    onChange={(e) => {
                      setCallResult(null);
                      setPlateInput(e.target.value.toUpperCase());
                    }}
                    placeholder="Ex: ABC-1234"
                    maxLength={10}
                    style={{
                      flex: 1,
                      padding: '8px 10px',
                      backgroundColor: '#090d0b',
                      border: '2px solid #38bdf8',
                      color: '#e0f2fe',
                      fontSize: 13.5,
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
                      padding: '8px 12px',
                      fontSize: 11.5,
                      fontWeight: 700,
                      backgroundColor: '#1e4a63',
                    }}
                  >
                    Informar Placa
                  </button>
                </form>

                {callResult && callResult.record && (
                  <div
                    style={{
                      padding: 11,
                      backgroundColor: '#18241d',
                      border: '1px solid #4ade80',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 5,
                    }}
                  >
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: '#4ade80' }}>
                      ✓ RETORNO NA LINHA — PLACA {callResult.record.plate}
                    </div>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: '#f8fafc' }}>
                      Proprietário: {callResult.record.owner}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#cbd5e1' }}>
                      Veículo: {callResult.record.vehicle}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#cbd5e1' }}>
                      Situação: {callResult.record.status}
                    </div>
                    <div style={{ fontSize: 11, color: '#fde047', marginTop: 2 }}>
                      {callResult.record.notes}
                    </div>

                    <button
                      type="button"
                      disabled={isMatchedRecordPinned}
                      onClick={() => handleSendPlateToBoard(callResult.record!)}
                      className="pp-bevel-btn"
                      style={{
                        marginTop: 6,
                        alignSelf: 'flex-start',
                        padding: '6px 11px',
                        fontSize: 11,
                        fontWeight: 700,
                        backgroundColor: isMatchedRecordPinned ? '#28362c' : '#5c5228',
                        color: isMatchedRecordPinned ? '#86efac' : '#fef08a',
                        cursor: isMatchedRecordPinned ? 'default' : 'pointer',
                      }}
                    >
                      {isMatchedRecordPinned
                        ? '✓ Enviado ao Quadro'
                        : '📌 Enviar para o Quadro'}
                    </button>
                  </div>
                )}

                {callResult && !callResult.record && (
                  <div
                    style={{
                      padding: 10,
                      backgroundColor: '#291818',
                      border: '1px solid #f87171',
                      fontSize: 11.5,
                      color: '#fecaca',
                    }}
                  >
                    Central INFOPOL: “Placa <strong>{callResult.queriedPlate}</strong> não
                    localizada no sistema.”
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
            borderRadius: 16,
            padding: '10px 12px 8px',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5, width: 92 }}>
              <button
                type="button"
                onClick={() => {
                  setScreen('emails');
                  setSelectedEmailId(null);
                  setSelectedAttachmentId(null);
                }}
                className="pp-bevel-btn"
                style={{ padding: '4px 0', fontSize: 10, fontWeight: 700 }}
              >
                E-MAIL
              </button>
              <button
                type="button"
                onClick={() => setScreen('contacts')}
                className="pp-bevel-btn"
                style={{
                  padding: '4px 0',
                  fontSize: 10.5,
                  fontWeight: 700,
                  backgroundColor: '#1e462a',
                  color: '#86efac',
                }}
              >
                ✆ CONTATOS
              </button>
            </div>

            <div
              style={{
                width: 86,
                height: 56,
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
                onClick={() => scrollScreen(-90)}
                title="Rolar para cima"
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
                onClick={() => {
                  setScreen('emails');
                  setSelectedAttachmentId(null);
                }}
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
                onClick={goHome}
                title="Menu Inicial"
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
                MENU
              </button>
              <button
                type="button"
                onClick={() => setScreen('contacts')}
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
                onClick={() => scrollScreen(90)}
                title="Rolar para baixo"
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

            <div style={{ display: 'flex', flexDirection: 'column', gap: 5, width: 92 }}>
              <button
                type="button"
                onClick={goHome}
                className="pp-bevel-btn"
                style={{ padding: '4px 0', fontSize: 10, fontWeight: 700 }}
              >
                INÍCIO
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
                  padding: '5px 6px',
                  borderRadius: 6,
                  display: 'flex',
                  alignItems: 'baseline',
                  justifyContent: 'center',
                  gap: 5,
                  backgroundColor: '#2d312c',
                }}
              >
                <span style={{ fontSize: 13.5, fontWeight: 700, color: '#f8fafc' }}>
                  {key.digit}
                </span>
                <span style={{ fontSize: 8.5, color: '#9ca3af', letterSpacing: '0.04em' }}>
                  {key.sub}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
  );

  if (isBoardOpen) {
    return (
      <div
        style={{
          position: 'fixed',
          right: 22,
          top: '50%',
          transform: 'translateY(-50%)',
          zIndex: 38,
          pointerEvents: 'auto',
        }}
      >
        {phoneBody}
      </div>
    );
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 30,
        background: 'linear-gradient(to left, rgba(6, 8, 6, 0.55), rgba(6, 8, 6, 0) 60%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-end',
        padding: '12px 4vw 12px 12px',
        perspective: 1500,
        pointerEvents: 'auto',
      }}
      onClick={() => setNotebookOpen(false)}
    >
      {/* Tirado do bolso: sobe pela direita, levemente virado para o detetive */}
      <div className="pp-phone-in" style={{ width: '100%', maxWidth: 440 }}>
        {phoneBody}
      </div>
    </div>
  );
}
