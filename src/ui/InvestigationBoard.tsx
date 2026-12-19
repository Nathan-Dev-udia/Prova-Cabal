import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import {
  useGameStore,
  type BoardCard,
  type PostItColor,
} from '../store/useGameStore';
import { CaseTimeline } from './CaseTimeline';
import { CLUE_CATEGORY_META } from './clueCategories';
import { CluePaper } from './CluePaper';

const STICKY_COLORS: Record<
  PostItColor,
  { label: string; bg: string; fold: string; border: string; text: string }
> = {
  yellow: {
    label: 'Amarelo',
    bg: '#e8d56b',
    fold: '#bfa83b',
    border: '#a8922c',
    text: '#1f1c0b',
  },
  blue: {
    label: 'Azul',
    bg: '#84b2dc',
    fold: '#5584b0',
    border: '#446f96',
    text: '#0e1b29',
  },
  orange: {
    label: 'Laranja',
    bg: '#dfa067',
    fold: '#b5743c',
    border: '#995e2c',
    text: '#241305',
  },
  pink: {
    label: 'Rosa',
    bg: '#d993a6',
    fold: '#b06478',
    border: '#964f63',
    text: '#260c14',
  },
  cream: {
    label: 'Creme',
    bg: '#e8e1cc',
    fold: '#c7bea3',
    border: '#8c8369',
    text: '#1c1a13',
  },
};

const LINK_COLORS = [
  { id: 'red', hex: '#dc2626', label: 'Vermelho' },
  { id: 'yellow', hex: '#eab308', label: 'Amarelo' },
  { id: 'blue', hex: '#38bdf8', label: 'Azul' },
  { id: 'green', hex: '#22c55e', label: 'Verde' },
  { id: 'white', hex: '#e2e8f0', label: 'Branco' },
] as const;

function getDefaultCardSize(kind: BoardCard['kind']): { w: number; h: number } {
  switch (kind) {
    case 'frame':
      return { w: 420, h: 340 };
    case 'postit':
      return { w: 156, h: 156 };
    case 'unknown':
      return { w: 164, h: 196 };
    case 'image':
      return { w: 224, h: 210 };
    case 'suspect':
      return { w: 186, h: 228 };
    case 'clue':
      return { w: 216, h: 228 };
  }
}

function getCardDimensions(card: BoardCard): { w: number; h: number } {
  const def = getDefaultCardSize(card.kind);
  return {
    w: card.width ?? def.w,
    h: card.height ?? def.h,
  };
}

function clampZoom(z: number): number {
  return Math.max(0.25, Math.min(2.0, z));
}

function CursorIcon() {
  return (
    <svg viewBox="0 0 18 18" width="17" height="17" shapeRendering="crispEdges">
      <polygon
        points="3,2 3,14 6.5,11 9,16 11,15 8.5,10 13,10"
        fill="#e6e2d3"
        stroke="#141712"
        strokeWidth="1.2"
      />
    </svg>
  );
}

function SuspectPortrait({ name }: { name: string }) {
  const lower = name.toLowerCase();
  const isSonia = lower.includes('sônia') || lower.includes('sonia') || lower.includes('nair');
  const isCarlos = lower.includes('carlos') || lower.includes('daniel') || lower.includes('heitor');
  const isRenata = lower.includes('renata') || lower.includes('beatriz') || lower.includes('clara');
  const isHelena = lower.includes('helena') || lower.includes('lauro');
  const hasBun = lower.includes('sônia') || lower.includes('sonia') || lower.includes('helena') || lower.includes('nair');

  const bg = isCarlos ? '#334155' : isSonia ? '#3f3b47' : isRenata ? '#4a3338' : isHelena ? '#38423f' : '#2f3d36';
  const hair = isCarlos
    ? '#9ca3af'
    : isSonia
      ? '#44322a'
      : isRenata
        ? '#5b2a1c'
        : isHelena
          ? '#d6d3cb'
          : lower.includes('tulio') || lower.includes('túlio')
            ? '#cbd5e1'
            : '#2b1e16';
  const outfit = isCarlos ? '#1e293b' : isSonia ? '#475569' : isRenata ? '#292b3a' : isHelena ? '#6b5b73' : '#52525b';
  const tieOrCollar = isCarlos ? '#991b1b' : isSonia || isRenata ? '#e2e8f0' : isHelena ? '#c4b5fd' : '#ca8a04';

  return (
    <svg
      viewBox="0 0 80 80"
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid slice"
      shapeRendering="crispEdges"
    >
      <rect x="0" y="0" width="80" height="80" fill={bg} />
      <rect x="10" y="54" width="60" height="26" fill={outfit} />
      <rect x="36" y="54" width="8" height="24" fill={tieOrCollar} />
      <rect x="33" y="45" width="14" height="10" fill="#d9ad8b" />
      <rect x="24" y="18" width="32" height="30" fill="#e2b89b" />
      <rect x="22" y="14" width="36" height="10" fill={hair} />
      <rect x="22" y="18" width="5" height="14" fill={hair} />
      <rect x="53" y="18" width="5" height="14" fill={hair} />
      {isRenata && (
        <>
          <rect x="20" y="18" width="6" height="36" fill={hair} />
          <rect x="54" y="18" width="6" height="36" fill={hair} />
        </>
      )}
      {hasBun && <rect x="30" y="8" width="20" height="8" fill={hair} />}
      <rect x="29" y="29" width="6" height="4" fill="#1e293b" />
      <rect x="45" y="29" width="6" height="4" fill="#1e293b" />
      <rect x="28" y="26" width="8" height="2" fill={hair} />
      <rect x="44" y="26" width="8" height="2" fill={hair} />
      <rect x="34" y="40" width="12" height="2" fill="#8c5843" />
    </svg>
  );
}

export function InvestigationBoard() {
  const isBoardOpen = useGameStore((s) => s.isBoardOpen);
  const isNotebookOpen = useGameStore((s) => s.isNotebookOpen);
  const activeModal = useGameStore((s) => s.activeModal);
  const unreadEmailCount = useGameStore(
    (s) => s.phoneEmails.filter((m) => !m.isRead).length
  );
  const setBoardOpen = useGameStore((s) => s.setBoardOpen);
  const toggleNotebook = useGameStore((s) => s.toggleNotebook);
  const collectedClues = useGameStore((s) => s.collectedClues);
  const cluePhotos = useGameStore((s) => s.cluePhotos);
  const cameraPhotos = useGameStore((s) => s.cameraPhotos);
  const removeCameraPhoto = useGameStore((s) => s.removeCameraPhoto);
  const statements = useGameStore((s) => s.statements);
  const boardCards = useGameStore((s) => s.boardCards);
  const boardLinks = useGameStore((s) => s.boardLinks);
  const notepadText = useGameStore((s) => s.notepadText);
  const addBoardCard = useGameStore((s) => s.addBoardCard);
  const updateBoardCard = useGameStore((s) => s.updateBoardCard);
  const removeBoardCard = useGameStore((s) => s.removeBoardCard);
  const addBoardLink = useGameStore((s) => s.addBoardLink);
  const updateBoardLink = useGameStore((s) => s.updateBoardLink);
  const removeBoardLink = useGameStore((s) => s.removeBoardLink);
  const setNotepadText = useGameStore((s) => s.setNotepadText);

  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);

  const [openTool, setOpenTool] = useState<'none' | 'sticky'>('none');
  /** Painel lateral aberto: só um por vez, para o quadro não ficar espremido. */
  const [sidePanel, setSidePanel] = useState<'none' | 'notepad' | 'timeline'>('none');
  const isNotepadOpen = sidePanel === 'notepad';
  const isTimelineOpen = sidePanel === 'timeline';
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [expandedCardId, setExpandedCardId] = useState<string | null>(null);

  const [isLinkMode, setIsLinkMode] = useState(false);
  const [activeLinkColor, setActiveLinkColor] = useState<string>(LINK_COLORS[0].hex);
  const [linkSourceId, setLinkSourceId] = useState<string | null>(null);
  const [linkPointerWorld, setLinkPointerWorld] = useState<{ x: number; y: number } | null>(null);

  const [editingLinkId, setEditingLinkId] = useState<string | null>(null);
  const [editingLinkDraft, setEditingLinkDraft] = useState('');
  const [isInspectPanelHidden, setIsInspectPanelHidden] = useState(false);
  const [photoPicker, setPhotoPicker] = useState<
    null | { mode: 'new' } | { mode: 'card'; cardId: string }
  >(null);

  useEffect(() => {
    if (isBoardOpen) setIsInspectPanelHidden(false);
  }, [isBoardOpen, activeModal]);

  const canvasRef = useRef<HTMLDivElement | null>(null);

  const dragCardRef = useRef<{
    cardId: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const resizeCardRef = useRef<{
    cardId: string;
    kind: BoardCard['kind'];
    startClientX: number;
    startClientY: number;
    origW: number;
    origH: number;
  } | null>(null);

  const panDragRef = useRef<{
    startClientX: number;
    startClientY: number;
    origPanX: number;
    origPanY: number;
  } | null>(null);

  if (!isBoardOpen) return null;

  const inspectModal = activeModal?.type === 'inspect' ? activeModal : null;
  const inspectMeta = inspectModal?.category ? CLUE_CATEGORY_META[inspectModal.category] : null;
  const isInspectPanelOpen = Boolean(inspectModal && !isInspectPanelHidden);

  const getDropWorldPos = () => {
    const rect = canvasRef.current?.getBoundingClientRect();
    const w = rect?.width ?? 900;
    const h = rect?.height ?? 560;
    const offset = (boardCards.length % 6) * 26 - 60;
    return {
      x: Math.round((w / 2 - pan.x) / zoom - 90 + offset),
      y: Math.round((h / 2 - pan.y) / zoom - 85 + offset * 0.6),
    };
  };

  const clientToWorld = (clientX: number, clientY: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (clientX - rect.left - pan.x) / zoom,
      y: (clientY - rect.top - pan.y) / zoom,
    };
  };

  const handleWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const cursorX = event.clientX - rect.left;
    const cursorY = event.clientY - rect.top;
    const factor = event.deltaY > 0 ? 0.9 : 1.1;
    const nextZoom = clampZoom(zoom * factor);
    if (nextZoom === zoom) return;

    const worldX = (cursorX - pan.x) / zoom;
    const worldY = (cursorY - pan.y) / zoom;

    setZoom(nextZoom);
    setPan({
      x: cursorX - worldX * nextZoom,
      y: cursorY - worldY * nextZoom,
    });
  };

  const handleCanvasPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (target.closest('[data-board-card]') || target.closest('[data-board-ui]')) {
      return;
    }
    setSelectedCardId(null);
    event.currentTarget.setPointerCapture(event.pointerId);
    panDragRef.current = {
      startClientX: event.clientX,
      startClientY: event.clientY,
      origPanX: pan.x,
      origPanY: pan.y,
    };
  };

  const handleCanvasPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (isLinkMode && linkSourceId) {
      setLinkPointerWorld(clientToWorld(event.clientX, event.clientY));
    }

    if (resizeCardRef.current) {
      const r = resizeCardRef.current;
      const dx = (event.clientX - r.startClientX) / zoom;
      const dy = (event.clientY - r.startClientY) / zoom;
      const minW = r.kind === 'frame' ? 220 : 120;
      const minH = r.kind === 'frame' ? 160 : 120;
      updateBoardCard(r.cardId, {
        width: Math.max(minW, Math.round(r.origW + dx)),
        height: Math.max(minH, Math.round(r.origH + dy)),
      });
      return;
    }

    if (dragCardRef.current) {
      const d = dragCardRef.current;
      const dx = (event.clientX - d.startClientX) / zoom;
      const dy = (event.clientY - d.startClientY) / zoom;
      updateBoardCard(d.cardId, {
        x: Math.round(d.origX + dx),
        y: Math.round(d.origY + dy),
      });
      return;
    }

    if (panDragRef.current) {
      const p = panDragRef.current;
      setPan({
        x: p.origPanX + (event.clientX - p.startClientX),
        y: p.origPanY + (event.clientY - p.startClientY),
      });
    }
  };

  const handleCanvasPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragCardRef.current = null;
    resizeCardRef.current = null;
    panDragRef.current = null;
  };

  const handleCardPointerDown = (
    event: ReactPointerEvent<HTMLDivElement>,
    card: BoardCard
  ) => {
    event.stopPropagation();
    setSelectedCardId(card.id);

    if (isLinkMode) return;
    const target = event.target as HTMLElement;
    if (
      target.closest('button') ||
      target.closest('input') ||
      target.closest('textarea') ||
      target.closest('[data-resize-handle]')
    ) {
      return;
    }
    dragCardRef.current = {
      cardId: card.id,
      startClientX: event.clientX,
      startClientY: event.clientY,
      origX: card.x,
      origY: card.y,
    };
  };

  const handleResizePointerDown = (
    event: ReactPointerEvent<HTMLDivElement>,
    card: BoardCard
  ) => {
    event.stopPropagation();
    const dim = getCardDimensions(card);
    resizeCardRef.current = {
      cardId: card.id,
      kind: card.kind,
      startClientX: event.clientX,
      startClientY: event.clientY,
      origW: dim.w,
      origH: dim.h,
    };
  };

  const dropStickyNote = (color: PostItColor) => {
    const pos = getDropWorldPos();
    const id = `postit_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    addBoardCard({
      id,
      kind: 'postit',
      title: '',
      body: '',
      color,
      x: pos.x,
      y: pos.y,
    });
    setSelectedCardId(id);
    setOpenTool('none');
  };

  const dropUnknownCard = () => {
    const pos = getDropWorldPos();
    const id = `unknown_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    addBoardCard({
      id,
      kind: 'unknown',
      title: 'Desconhecido',
      body: '',
      color: 'cream',
      x: pos.x,
      y: pos.y,
    });
    setSelectedCardId(id);
    setOpenTool('none');
  };

  const dropFrameCard = () => {
    const pos = getDropWorldPos();
    const id = `frame_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    addBoardCard({
      id,
      kind: 'frame',
      title: 'Grupo / Local',
      body: '',
      color: 'cream',
      x: pos.x - 110,
      y: pos.y - 70,
      width: 420,
      height: 340,
    });
    setSelectedCardId(id);
    setOpenTool('none');
  };

  const handleCardClickInLinkMode = (cardId: string) => {
    if (!isLinkMode) return;
    if (!linkSourceId) {
      setLinkSourceId(cardId);
      return;
    }
    if (linkSourceId === cardId) {
      setLinkSourceId(null);
      setLinkPointerWorld(null);
      return;
    }
    addBoardLink(linkSourceId, cardId, '', activeLinkColor);
    setLinkSourceId(null);
    setLinkPointerWorld(null);
    setIsLinkMode(false);
  };

  const commitLinkLabel = (linkId: string) => {
    updateBoardLink(linkId, { label: editingLinkDraft });
    setEditingLinkId(null);
  };

  const orderedCards = [
    ...boardCards.filter((c) => c.kind === 'frame'),
    ...boardCards.filter((c) => c.kind !== 'frame'),
  ];

  const expandedCard =
    expandedCardId !== null
      ? boardCards.find((c) => c.id === expandedCardId) ?? null
      : null;

  const expandedClue = collectedClues.find((c) => c.id === expandedCard?.sourceId) ?? null;
  const expandedStatement = statements.find((st) => st.id === expandedCard?.sourceId) ?? null;

  const linkSourceCard =
    isLinkMode && linkSourceId
      ? boardCards.find((c) => c.id === linkSourceId) ?? null
      : null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 32,
        background: 'rgba(6, 8, 6, 0.84)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 10,
        pointerEvents: 'auto',
      }}
      onClick={() => setBoardOpen(false)}
    >
      <div
        className="pp-panel"
        style={{
          width: '96vw',
          maxWidth: 1340,
          height: '92vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          color: '#e6e2d3',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bureaucratic Bar */}
        <div
          style={{
            padding: '8px 14px',
            backgroundColor: '#1e221b',
            borderBottom: '2px solid #3f443a',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span
              style={{
                backgroundColor: '#141712',
                color: '#d9b44a',
                border: '1px solid #575b4f',
                padding: '3px 9px',
                fontSize: 11.5,
                fontWeight: 700,
                letterSpacing: '0.08em',
              }}
            >
              QUADRO DE INVESTIGAÇÃO
            </span>

            <span style={{ fontSize: 11, color: '#9ca3af' }}>
              Arraste o fundo para mover · Roda do mouse para zoom
            </span>
          </div>

          <button
            type="button"
            onClick={() => setBoardOpen(false)}
            className="pp-bevel-btn"
            style={{ padding: '5px 12px', fontSize: 11.5, fontWeight: 700 }}
          >
            FECHAR [ESC / Q]
          </button>
        </div>

        {/* Main Row: Dark Corkboard Canvas + Docked Bloco de Notas */}
        <div style={{ flex: 1, display: 'flex', minHeight: 0, overflow: 'hidden' }}>
          {/* Infinite Corkboard Canvas */}
          <div
            ref={canvasRef}
            onWheel={handleWheel}
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUp}
            style={{
              position: 'relative',
              flex: 1,
              overflow: 'hidden',
              backgroundColor: '#2a2219',
              backgroundImage:
                'linear-gradient(to right, rgba(217, 180, 74, 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(217, 180, 74, 0.08) 1px, transparent 1px)',
              backgroundSize: `${36 * zoom}px ${36 * zoom}px`,
              backgroundPosition: `${pan.x}px ${pan.y}px`,
              boxShadow: 'inset 0 0 48px rgba(0,0,0,0.65)',
              cursor: isLinkMode
                ? 'crosshair'
                : panDragRef.current
                  ? 'grabbing'
                  : 'grab',
            }}
          >
            {boardCards.length === 0 && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  pointerEvents: 'none',
                }}
              >
                <div
                  className="pp-panel"
                  style={{
                    padding: '16px 22px',
                    textAlign: 'center',
                    maxWidth: 440,
                    fontSize: 12.5,
                    lineHeight: 1.5,
                    color: '#e6e2d3',
                  }}
                >
                  Use a barra à esquerda para criar <strong>Notas Adesivas</strong>,{' '}
                  <strong>Cards Desconhecidos (?)</strong>, <strong>Fotos da Câmera</strong> e{' '}
                  <strong>Áreas</strong>, ou para abrir o <strong>Bloco de Notas</strong> e a{' '}
                  <strong>Linha do Tempo</strong>.
                </div>
              </div>
            )}

            {/* Transformed World Layer */}
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: '0 0',
                width: 1,
                height: 1,
              }}
            >
              {/* Colored Curved Arrows SVG */}
              <svg
                style={{
                  position: 'absolute',
                  left: -4000,
                  top: -4000,
                  width: 8000,
                  height: 8000,
                  pointerEvents: 'none',
                  zIndex: 2,
                  overflow: 'visible',
                }}
              >
                <defs>
                  {LINK_COLORS.map((lc) => (
                    <marker
                      key={lc.id}
                      id={`pp-arrow-${lc.id}`}
                      markerWidth="8"
                      markerHeight="8"
                      refX="6"
                      refY="3"
                      orient="auto"
                    >
                      <path d="M0,0 L0,6 L7,3 z" fill={lc.hex} />
                    </marker>
                  ))}
                </defs>

                {boardLinks.map((link) => {
                  const from = boardCards.find((c) => c.id === link.fromId);
                  const to = boardCards.find((c) => c.id === link.toId);
                  if (!from || !to) return null;
                  const fDim = getCardDimensions(from);
                  const tDim = getCardDimensions(to);
                  const x1 = from.x + fDim.w / 2 + 4000;
                  const y1 = from.y + fDim.h / 2 + 4000;
                  const x2 = to.x + tDim.w / 2 + 4000;
                  const y2 = to.y + tDim.h / 2 + 4000;
                  const mx = (x1 + x2) / 2;
                  const my = (y1 + y2) / 2 - 28;
                  const colorObj =
                    LINK_COLORS.find((c) => c.hex === link.color) ?? LINK_COLORS[0];
                  return (
                    <path
                      key={link.id}
                      d={`M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`}
                      fill="none"
                      stroke={colorObj.hex}
                      strokeWidth="2.4"
                      markerEnd={`url(#pp-arrow-${colorObj.id})`}
                    />
                  );
                })}

                {/* Live Preview Line while picking Card B */}
                {linkSourceCard && linkPointerWorld && (() => {
                  const fDim = getCardDimensions(linkSourceCard);
                  const x1 = linkSourceCard.x + fDim.w / 2 + 4000;
                  const y1 = linkSourceCard.y + fDim.h / 2 + 4000;
                  const x2 = linkPointerWorld.x + 4000;
                  const y2 = linkPointerWorld.y + 4000;
                  return (
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={activeLinkColor}
                      strokeWidth="2"
                      strokeDasharray="6 4"
                    />
                  );
                })()}
              </svg>

              {/* Inline-Editable Link Label Badges + Color Swatches */}
              {boardLinks.map((link) => {
                const from = boardCards.find((c) => c.id === link.fromId);
                const to = boardCards.find((c) => c.id === link.toId);
                if (!from || !to) return null;
                const fDim = getCardDimensions(from);
                const tDim = getCardDimensions(to);
                const midX = (from.x + fDim.w / 2 + to.x + tDim.w / 2) / 2;
                const midY = (from.y + fDim.h / 2 + to.y + tDim.h / 2) / 2 - 14;
                const isEditing = editingLinkId === link.id;
                const lineColor = link.color || LINK_COLORS[0].hex;

                return (
                  <div
                    key={`${link.id}-lbl`}
                    data-board-ui="true"
                    style={{
                      position: 'absolute',
                      left: midX,
                      top: midY,
                      transform: 'translate(-50%, -50%)',
                      zIndex: 5,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      backgroundColor: '#1f231c',
                      border: `1.5px solid ${lineColor}`,
                      padding: '2px 6px',
                      boxShadow: '2px 2px 0 rgba(0,0,0,0.65)',
                    }}
                  >
                    {isEditing ? (
                      <input
                        type="text"
                        autoFocus
                        value={editingLinkDraft}
                        onChange={(e) => setEditingLinkDraft(e.target.value)}
                        onBlur={() => commitLinkLabel(link.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitLinkLabel(link.id);
                          if (e.key === 'Escape') setEditingLinkId(null);
                        }}
                        placeholder="Nomear ligação..."
                        maxLength={32}
                        style={{
                          width: 120,
                          backgroundColor: '#11140f',
                          border: '1px solid #d9b44a',
                          color: '#fef08a',
                          fontFamily: 'monospace',
                          fontSize: 10.5,
                          padding: '1px 4px',
                          outline: 'none',
                        }}
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingLinkId(link.id);
                          setEditingLinkDraft(link.label);
                        }}
                        style={{
                          border: 'none',
                          background: 'transparent',
                          color: link.label ? '#fef08a' : '#e2e8f0',
                          fontFamily: 'monospace',
                          fontSize: 10.5,
                          fontWeight: 700,
                          cursor: 'pointer',
                          padding: 0,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {link.label || '+ nomear'}
                      </button>
                    )}

                    {/* Quick Line Color Swatches */}
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                      {LINK_COLORS.map((lc) => (
                        <button
                          key={lc.id}
                          type="button"
                          title={`Cor: ${lc.label}`}
                          onClick={() => updateBoardLink(link.id, { color: lc.hex })}
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            backgroundColor: lc.hex,
                            border:
                              lineColor === lc.hex
                                ? '1.5px solid #ffffff'
                                : '1px solid #141712',
                            padding: 0,
                            cursor: 'pointer',
                          }}
                        />
                      ))}
                    </span>

                    <button
                      type="button"
                      onClick={() => removeBoardLink(link.id)}
                      title="Remover ligação"
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: '#f87171',
                        fontWeight: 700,
                        fontSize: 11,
                        cursor: 'pointer',
                        padding: 0,
                        lineHeight: 1,
                      }}
                    >
                      ×
                    </button>
                  </div>
                );
              })}

              {/* World Cards */}
              {orderedCards.map((card) => {
                const dim = getCardDimensions(card);
                const isSelected = selectedCardId === card.id;
                const isLinkOrigin = linkSourceId === card.id;

                if (card.kind === 'frame') {
                  return (
                    <div
                      key={card.id}
                      data-board-card="true"
                      onPointerDown={(e) => handleCardPointerDown(e, card)}
                      onClick={() => handleCardClickInLinkMode(card.id)}
                      style={{
                        position: 'absolute',
                        left: card.x,
                        top: card.y,
                        width: dim.w,
                        height: dim.h,
                        backgroundColor: 'rgba(20, 23, 18, 0.56)',
                        border: isLinkOrigin
                          ? `2px solid ${activeLinkColor}`
                          : isSelected
                            ? '2px solid #d9b44a'
                            : '1.5px dashed #7a735b',
                        zIndex: 1,
                        cursor: isLinkMode ? 'crosshair' : 'move',
                      }}
                    >
                      <div
                        style={{
                          position: 'absolute',
                          top: -26,
                          left: 0,
                          right: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 6,
                        }}
                      >
                        <input
                          type="text"
                          value={card.title}
                          onChange={(e) =>
                            updateBoardCard(card.id, { title: e.target.value })
                          }
                          style={{
                            border: 'none',
                            background: 'rgba(20, 23, 18, 0.8)',
                            padding: '2px 6px',
                            fontFamily: 'monospace',
                            fontSize: 13,
                            fontWeight: 700,
                            color: '#d9b44a',
                            outline: 'none',
                            width: '82%',
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => removeBoardCard(card.id)}
                          style={{
                            border: 'none',
                            background: 'rgba(20,23,18,0.8)',
                            color: '#fca5a5',
                            cursor: 'pointer',
                            fontSize: 13,
                            fontWeight: 700,
                            padding: '1px 5px',
                          }}
                        >
                          ×
                        </button>
                      </div>

                      {isSelected && (
                        <div
                          data-resize-handle="true"
                          onPointerDown={(e) => handleResizePointerDown(e, card)}
                          title="Arrastar para redimensionar"
                          style={{
                            position: 'absolute',
                            right: -5,
                            bottom: -5,
                            width: 12,
                            height: 12,
                            backgroundColor: '#d9b44a',
                            border: '2px solid #151813',
                            cursor: 'nwse-resize',
                          }}
                        />
                      )}
                    </div>
                  );
                }

                if (card.kind === 'postit') {
                  const palette = STICKY_COLORS[card.color];
                  return (
                    <div
                      key={card.id}
                      data-board-card="true"
                      onPointerDown={(e) => handleCardPointerDown(e, card)}
                      onClick={() => handleCardClickInLinkMode(card.id)}
                      style={{
                        position: 'absolute',
                        left: card.x,
                        top: card.y,
                        width: dim.w,
                        height: dim.h,
                        backgroundColor: palette.bg,
                        color: palette.text,
                        border: isLinkOrigin
                          ? `2.5px solid ${activeLinkColor}`
                          : isSelected
                            ? '2.5px solid #d9b44a'
                            : `1.5px solid ${palette.border}`,
                        boxShadow: '4px 6px 0 rgba(0, 0, 0, 0.42)',
                        padding: '8px 9px 12px',
                        display: 'flex',
                        flexDirection: 'column',
                        zIndex: isSelected || isLinkOrigin ? 6 : 3,
                        cursor: isLinkMode ? 'crosshair' : 'grab',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <span
                          style={{
                            width: 9,
                            height: 9,
                            borderRadius: '50%',
                            backgroundColor: '#b91c1c',
                            border: '1px solid #450a0a',
                          }}
                        />
                        <div style={{ display: 'flex', gap: 5 }}>
                          <button
                            type="button"
                            onClick={() => setExpandedCardId(card.id)}
                            title="Expandir nota"
                            style={{
                              border: 'none',
                              background: 'transparent',
                              color: palette.text,
                              opacity: 0.7,
                              cursor: 'pointer',
                              fontWeight: 700,
                              fontSize: 12,
                              lineHeight: 1,
                              padding: 0,
                            }}
                          >
                            ⤢
                          </button>
                          <button
                            type="button"
                            onClick={() => removeBoardCard(card.id)}
                            title="Remover nota"
                            style={{
                              border: 'none',
                              background: 'transparent',
                              color: palette.text,
                              opacity: 0.7,
                              cursor: 'pointer',
                              fontWeight: 700,
                              fontSize: 13,
                              lineHeight: 1,
                              padding: 0,
                            }}
                          >
                            ×
                          </button>
                        </div>
                      </div>

                      <textarea
                        value={card.body}
                        onChange={(e) =>
                          updateBoardCard(card.id, { body: e.target.value })
                        }
                        placeholder="Escreva sua anotação..."
                        style={{
                          flex: 1,
                          marginTop: 6,
                          border: 'none',
                          background: 'transparent',
                          resize: 'none',
                          fontFamily: 'monospace',
                          fontSize: 12,
                          lineHeight: 1.38,
                          textAlign: 'center',
                          color: palette.text,
                          outline: 'none',
                        }}
                      />

                      <div
                        style={{
                          position: 'absolute',
                          right: 0,
                          bottom: 0,
                          width: 14,
                          height: 14,
                          background: `linear-gradient(135deg, ${palette.fold} 50%, #2a2219 50%)`,
                          pointerEvents: 'none',
                        }}
                      />

                      {isSelected && (
                        <div
                          data-resize-handle="true"
                          onPointerDown={(e) => handleResizePointerDown(e, card)}
                          title="Arrastar para redimensionar"
                          style={{
                            position: 'absolute',
                            right: -5,
                            bottom: -5,
                            width: 11,
                            height: 11,
                            backgroundColor: '#d9b44a',
                            border: '2px solid #151813',
                            cursor: 'nwse-resize',
                          }}
                        />
                      )}
                    </div>
                  );
                }

                /* Dossier / Polaroid Cards (Clue, Envolvido, Unknown, Image) */
                return (
                  <div
                    key={card.id}
                    data-board-card="true"
                    onPointerDown={(e) => handleCardPointerDown(e, card)}
                    onClick={() => handleCardClickInLinkMode(card.id)}
                    style={{
                      position: 'absolute',
                      left: card.x,
                      top: card.y,
                      width: dim.w,
                      height: dim.h,
                      backgroundColor: '#e8e1cc',
                      color: '#1c1a13',
                      border: isLinkOrigin
                        ? `2.5px solid ${activeLinkColor}`
                        : isSelected
                          ? '2.5px solid #d9b44a'
                          : '2px solid #7d745a',
                      boxShadow: '4px 6px 0 rgba(0,0,0,0.5)',
                      padding: 8,
                      zIndex: isSelected || isLinkOrigin ? 6 : 3,
                      cursor: isLinkMode ? 'crosshair' : 'grab',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 4,
                        borderBottom: '1px solid #c7bea3',
                        paddingBottom: 3,
                        flexShrink: 0,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <span
                          style={{
                            width: 9,
                            height: 9,
                            borderRadius: '50%',
                            backgroundColor: '#b91c1c',
                            border: '1px solid #450a0a',
                          }}
                        />
                        <span style={{ fontSize: 9.5, fontWeight: 700, color: '#5c5441' }}>
                          {card.kind === 'suspect'
                            ? 'ENVOLVIDO'
                            : card.kind === 'unknown'
                              ? 'INDIVÍDUO ?'
                              : card.kind === 'image'
                                ? 'IMAGEM'
                                : 'EVIDÊNCIA'}
                        </span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <button
                          type="button"
                          onClick={() => setExpandedCardId(card.id)}
                          title="Expandir em tela"
                          style={{
                            border: '1px solid #8c8369',
                            background: '#dcd4bc',
                            color: '#1c1a13',
                            cursor: 'pointer',
                            fontWeight: 700,
                            fontSize: 11,
                            lineHeight: 1,
                            padding: '2px 4px',
                          }}
                        >
                          ⤢
                        </button>
                        <button
                          type="button"
                          onClick={() => removeBoardCard(card.id)}
                          title="Remover cartão"
                          style={{
                            border: 'none',
                            background: 'transparent',
                            color: '#7f1d1d',
                            cursor: 'pointer',
                            fontWeight: 700,
                            fontSize: 13,
                            lineHeight: 1,
                            padding: 0,
                          }}
                        >
                          ×
                        </button>
                      </div>
                    </div>

                    {card.kind === 'unknown' &&
                      (card.imageUrl ? (
                        <div
                          style={{
                            position: 'relative',
                            height: 96,
                            width: '100%',
                            border: '1px solid #8c8369',
                            flexShrink: 0,
                            overflow: 'hidden',
                            backgroundColor: '#141712',
                          }}
                        >
                          <img
                            src={card.imageUrl}
                            alt={card.title}
                            draggable={false}
                            style={{
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover',
                              imageRendering: 'pixelated',
                              display: 'block',
                            }}
                          />
                          <button
                            type="button"
                            title="Trocar foto"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (!isLinkMode) setPhotoPicker({ mode: 'card', cardId: card.id });
                            }}
                            style={{
                              position: 'absolute',
                              right: 4,
                              bottom: 4,
                              border: '1px solid #d9b44a',
                              background: 'rgba(20, 23, 18, 0.85)',
                              color: '#fef08a',
                              cursor: 'pointer',
                              fontSize: 11,
                              lineHeight: 1,
                              padding: '3px 4px',
                            }}
                          >
                            📷
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          title="Clique para colocar uma foto"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!isLinkMode) setPhotoPicker({ mode: 'card', cardId: card.id });
                          }}
                          style={{
                            height: 88,
                            backgroundColor: '#d9d1ba',
                            border: '1px dashed #8c8369',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 2,
                            color: '#991b1b',
                            flexShrink: 0,
                            cursor: isLinkMode ? 'crosshair' : 'pointer',
                            padding: 0,
                          }}
                        >
                          <span style={{ fontSize: 38, fontWeight: 800, lineHeight: 1 }}>?</span>
                          <span style={{ fontSize: 9, fontFamily: 'monospace', color: '#5c5441' }}>
                            clique p/ foto
                          </span>
                        </button>
                      ))}

                    {card.kind === 'suspect' && (
                      <div
                        style={{
                          height: 96,
                          border: '1px solid #8c8369',
                          overflow: 'hidden',
                          flexShrink: 0,
                        }}
                      >
                        <SuspectPortrait name={card.title} />
                      </div>
                    )}

                    {card.kind === 'image' && card.imageUrl && (
                      <img
                        src={card.imageUrl}
                        alt={card.title}
                        draggable={false}
                        style={{
                          width: '100%',
                          height: 102,
                          objectFit: 'cover',
                          border: '1px solid #8c8369',
                          imageRendering: 'pixelated',
                          display: 'block',
                          flexShrink: 0,
                        }}
                      />
                    )}

                    {card.sourceId && cluePhotos[card.sourceId] && (
                      <img
                        src={cluePhotos[card.sourceId]}
                        alt=""
                        draggable={false}
                        style={{
                          width: '100%',
                          height: 110,
                          objectFit: 'cover',
                          border: '1px solid #8c8369',
                          display: 'block',
                          flexShrink: 0,
                        }}
                      />
                    )}

                    {card.kind === 'unknown' || card.kind === 'image' ? (
                      <input
                        type="text"
                        value={card.title}
                        onChange={(e) =>
                          updateBoardCard(card.id, { title: e.target.value })
                        }
                        placeholder="Nome / Legenda..."
                        style={{
                          border: 'none',
                          borderBottom: '1px dashed #8c8369',
                          background: 'transparent',
                          fontFamily: 'monospace',
                          fontSize: 11.5,
                          fontWeight: 700,
                          textAlign: 'center',
                          color: '#1c1a13',
                          outline: 'none',
                          padding: '2px 0',
                          flexShrink: 0,
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          fontSize: 11.5,
                          fontWeight: 700,
                          color: '#14120d',
                          flexShrink: 0,
                        }}
                      >
                        {card.title}
                      </div>
                    )}

                    {/* Investigator's own editable notes (grows cleanly on resize) */}
                    <textarea
                      value={card.body}
                      onChange={(e) =>
                        updateBoardCard(card.id, { body: e.target.value })
                      }
                      placeholder="Anotação do investigador..."
                      style={{
                        flex: 1,
                        minHeight: 40,
                        border: '1px dashed rgba(140, 131, 105, 0.45)',
                        background: 'rgba(255, 255, 255, 0.25)',
                        padding: '4px 5px',
                        resize: 'none',
                        fontFamily: 'monospace',
                        fontSize: 10.5,
                        lineHeight: 1.35,
                        color: '#2b261c',
                        outline: 'none',
                      }}
                    />

                    {isSelected && (
                      <div
                        data-resize-handle="true"
                        onPointerDown={(e) => handleResizePointerDown(e, card)}
                        title="Arrastar para redimensionar"
                        style={{
                          position: 'absolute',
                          right: -5,
                          bottom: -5,
                          width: 11,
                          height: 11,
                          backgroundColor: '#d9b44a',
                          border: '2px solid #151813',
                          cursor: 'nwse-resize',
                        }}
                      />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Left Floating Vertical Bureaucratic Toolbar (including Bloco de Notas) */}
            <div
              data-board-ui="true"
              className="pp-panel"
              style={{
                position: 'absolute',
                left: 14,
                top: 14,
                zIndex: 10,
                padding: 6,
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <button
                type="button"
                title="Selecionar / Mover"
                onClick={() => {
                  setOpenTool('none');
                  setIsLinkMode(false);
                  setLinkSourceId(null);
                  setLinkPointerWorld(null);
                }}
                className="pp-bevel-btn"
                style={{
                  width: 38,
                  height: 38,
                  backgroundColor:
                    openTool === 'none' && !isLinkMode ? '#5c5228' : '#32372e',
                  borderColor:
                    openTool === 'none' && !isLinkMode ? '#d9b44a' : '#151813',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <CursorIcon />
              </button>

              {(
                [
                  {
                    id: 'sticky',
                    icon: '📝',
                    title: 'Notas Adesivas (Post-its)',
                    active: openTool === 'sticky',
                    onClick: () => {
                      setOpenTool((t) => (t === 'sticky' ? 'none' : 'sticky'));
                      setIsLinkMode(false);
                    },
                  },
                  {
                    id: 'unknown',
                    icon: '?',
                    title: 'Card Desconhecido (?)',
                    active: false,
                    onClick: dropUnknownCard,
                  },
                  {
                    id: 'image',
                    icon: '📷',
                    title: 'Fotos da Câmera',
                    active: photoPicker?.mode === 'new',
                    onClick: () => {
                      setOpenTool('none');
                      setIsLinkMode(false);
                      setPhotoPicker({ mode: 'new' });
                    },
                  },
                  {
                    id: 'frame',
                    icon: '⬜',
                    title: 'Adicionar Área / Grupo',
                    active: false,
                    onClick: dropFrameCard,
                  },
                  {
                    id: 'link',
                    icon: '↗',
                    title: 'Ligar Cartões com Linha',
                    active: isLinkMode,
                    onClick: () => {
                      setOpenTool('none');
                      setIsLinkMode((v) => !v);
                      setLinkSourceId(null);
                      setLinkPointerWorld(null);
                    },
                  },
                  {
                    id: 'notepad',
                    icon: '🗒',
                    title: 'Bloco de Notas do Detetive',
                    active: isNotepadOpen,
                    onClick: () => setSidePanel((p) => (p === 'notepad' ? 'none' : 'notepad')),
                  },
                  {
                    id: 'timeline',
                    icon: '🕑',
                    title: 'Linha do Tempo',
                    active: isTimelineOpen,
                    onClick: () => setSidePanel((p) => (p === 'timeline' ? 'none' : 'timeline')),
                  },
                ] as const
              ).map((btn) => (
                <button
                  key={btn.id}
                  type="button"
                  title={btn.title}
                  onClick={btn.onClick}
                  className="pp-bevel-btn"
                  style={{
                    width: 38,
                    height: 38,
                    fontSize: 16,
                    fontWeight: 700,
                    backgroundColor: btn.active ? '#5c5228' : '#32372e',
                    borderColor: btn.active ? '#d9b44a' : '#151813',
                    color: btn.id === 'unknown' ? '#fca5a5' : '#e6e2d3',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {btn.icon}
                </button>
              ))}

              <button
                type="button"
                title="Abrir / Guardar Telefone [N]"
                onClick={toggleNotebook}
                className="pp-bevel-btn"
                style={{
                  position: 'relative',
                  width: 38,
                  height: 38,
                  fontSize: 16,
                  fontWeight: 700,
                  backgroundColor: isNotebookOpen ? '#5c5228' : '#32372e',
                  borderColor: isNotebookOpen ? '#d9b44a' : '#151813',
                  color: '#fef08a',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                📱
                {unreadEmailCount > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: 2,
                      right: 2,
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      backgroundColor: '#dc2626',
                      border: '1px solid #ffffff',
                    }}
                  />
                )}
              </button>

              {inspectModal && (
                <button
                  type="button"
                  title="Item em Exame"
                  onClick={() => setIsInspectPanelHidden((v) => !v)}
                  className="pp-bevel-btn"
                  style={{
                    width: 38,
                    height: 38,
                    fontSize: 16,
                    fontWeight: 700,
                    backgroundColor: isInspectPanelOpen ? '#5c5228' : '#32372e',
                    borderColor: isInspectPanelOpen ? '#d9b44a' : '#151813',
                    color: '#e6e2d3',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  📄
                </button>
              )}
            </div>

            {/* Sticky-Note Pad Popover */}
            {openTool === 'sticky' && (
              <div
                data-board-ui="true"
                className="pp-panel"
                style={{
                  position: 'absolute',
                  left: 72,
                  top: 52,
                  zIndex: 12,
                  padding: 12,
                  width: 215,
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 700, color: '#d9b44a', marginBottom: 10 }}>
                  NOTAS ADESIVAS
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  {(['yellow', 'blue', 'orange', 'pink'] as const).map((color) => {
                    const p = STICKY_COLORS[color];
                    return (
                      <button
                        key={color}
                        type="button"
                        onClick={() => dropStickyNote(color)}
                        style={{
                          height: 64,
                          backgroundColor: p.bg,
                          border: `1.5px solid ${p.border}`,
                          boxShadow: `0 4px 0 ${p.fold}`,
                          cursor: 'pointer',
                          position: 'relative',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontFamily: 'monospace',
                          fontSize: 11,
                          fontWeight: 700,
                          color: p.text,
                        }}
                      >
                        {p.label}
                        <span
                          style={{
                            position: 'absolute',
                            right: 0,
                            bottom: 0,
                            width: 11,
                            height: 11,
                            background: `linear-gradient(135deg, ${p.fold} 50%, #262a23 50%)`,
                          }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Floating Link Mode Banner with Line Color Picker */}
            {isLinkMode && (
              <div
                data-board-ui="true"
                className="pp-panel"
                style={{
                  position: 'absolute',
                  top: 14,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  zIndex: 12,
                  borderColor: activeLinkColor,
                  padding: '7px 14px',
                  fontSize: 11.5,
                  color: '#f8fafc',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <span>
                  {!linkSourceId
                    ? 'Clique no 1º cartão para iniciar a ligação.'
                    : 'Clique no 2º cartão para conectar (clique na linha para nomear).'}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <span style={{ fontSize: 10, color: '#cbd5e1' }}>COR:</span>
                  {LINK_COLORS.map((lc) => (
                    <button
                      key={lc.id}
                      type="button"
                      title={lc.label}
                      onClick={() => setActiveLinkColor(lc.hex)}
                      style={{
                        width: 13,
                        height: 13,
                        borderRadius: '50%',
                        backgroundColor: lc.hex,
                        border:
                          activeLinkColor === lc.hex
                            ? '2px solid #ffffff'
                            : '1px solid #141712',
                        cursor: 'pointer',
                        padding: 0,
                      }}
                    />
                  ))}
                </span>
              </div>
            )}

            {/* Bottom-Right Zoom Bar */}
            <div
              data-board-ui="true"
              className="pp-panel"
              style={{
                position: 'absolute',
                right: 16,
                bottom: 16,
                zIndex: 10,
                padding: '5px 8px',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              <button
                type="button"
                onClick={() => setZoom((z) => clampZoom(z - 0.15))}
                className="pp-bevel-btn"
                style={{ width: 24, height: 24, padding: 0, fontWeight: 700 }}
              >
                −
              </button>
              <span style={{ minWidth: 42, textAlign: 'center', color: '#fef08a' }}>
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => clampZoom(z + 0.15))}
                className="pp-bevel-btn"
                style={{ width: 24, height: 24, padding: 0, fontWeight: 700 }}
              >
                +
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                }}
                className="pp-bevel-btn"
                style={{ padding: '3px 8px', fontSize: 11 }}
              >
                CENTRALIZAR
              </button>
            </div>
          </div>

          {isInspectPanelOpen && inspectModal && (
            <div
              data-board-ui="true"
              style={{
                width: 340,
                flexShrink: 0,
                backgroundColor: '#262a23',
                borderLeft: '3px solid #3f443a',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div
                style={{
                  padding: '8px 12px',
                  backgroundColor: '#1a1d18',
                  borderBottom: '2px solid #3f443a',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                  <span style={{ fontSize: 11.5, fontWeight: 700, color: '#d9b44a' }}>
                    EM EXAME
                  </span>
                  {inspectMeta && (
                    <span style={{ fontSize: 10.5, fontWeight: 700, color: inspectMeta.color }}>
                      · {inspectMeta.label}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setIsInspectPanelHidden(true)}
                  className="pp-bevel-btn"
                  style={{ padding: '2px 7px', fontSize: 11, fontWeight: 700 }}
                >
                  ×
                </button>
              </div>

              <div
                style={{
                  flex: 1,
                  overflowY: 'auto',
                  padding: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ fontSize: 15, fontWeight: 700, color: '#fef08a', lineHeight: 1.3 }}>
                  {inspectModal.title}
                </div>
                {inspectModal.document && <CluePaper document={inspectModal.document} />}
                {inspectModal.description && (
                  <div
                    style={{
                      fontSize: 12.5,
                      lineHeight: 1.5,
                      color: '#e6e2d3',
                      whiteSpace: 'pre-wrap',
                    }}
                  >
                    {inspectModal.description}
                  </div>
                )}
              </div>
            </div>
          )}

          {isTimelineOpen && <CaseTimeline onClose={() => setSidePanel('none')} />}

          {/* Docked Detective Ruled Notepad ("Bloco de Notas") */}
          {isNotepadOpen && (
            <div
              data-board-ui="true"
              style={{
                width: 320,
                flexShrink: 0,
                backgroundColor: '#262a23',
                borderLeft: '3px solid #3f443a',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div
                style={{
                  padding: '8px 12px',
                  backgroundColor: '#1a1d18',
                  borderBottom: '2px solid #3f443a',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span style={{ fontSize: 11.5, fontWeight: 700, color: '#d9b44a' }}>
                  BLOCO DE NOTAS DO DETETIVE
                </span>
                <button
                  type="button"
                  onClick={() => setSidePanel('none')}
                  className="pp-bevel-btn"
                  style={{ padding: '2px 7px', fontSize: 11, fontWeight: 700 }}
                >
                  ×
                </button>
              </div>

              <div
                style={{
                  position: 'relative',
                  flex: 1,
                  backgroundColor: '#efe8d2',
                  backgroundImage:
                    'repeating-linear-gradient(to bottom, transparent 0px, transparent 23px, rgba(59, 130, 246, 0.25) 23px, rgba(59, 130, 246, 0.25) 24px)',
                  padding: '12px 12px 12px 28px',
                  display: 'flex',
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    left: 20,
                    top: 0,
                    bottom: 0,
                    width: 2,
                    backgroundColor: 'rgba(185, 28, 28, 0.45)',
                    pointerEvents: 'none',
                  }}
                />
                <textarea
                  value={notepadText}
                  onChange={(e) => setNotepadText(e.target.value)}
                  placeholder="Anote horários, álibis, contradições e hipóteses livremente..."
                  style={{
                    width: '100%',
                    height: '100%',
                    border: 'none',
                    background: 'transparent',
                    resize: 'none',
                    fontFamily: 'monospace',
                    fontSize: 12.5,
                    lineHeight: '24px',
                    color: '#1c1a13',
                    outline: 'none',
                  }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Expanded Card Detail Modal ("⤢ Expandir") — Full text, no truncation */}
      {expandedCard && (
        <div
          data-board-ui="true"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 42,
            background: 'rgba(6, 8, 6, 0.86)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
          onClick={(e) => {
            e.stopPropagation();
            setExpandedCardId(null);
          }}
        >
          <div
            className="pp-panel"
            style={{
              width: '100%',
              maxWidth: 720,
              maxHeight: '90vh',
              overflowY: 'auto',
              padding: 18,
              color: '#e6e2d3',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderBottom: '2px solid #3f443a',
                paddingBottom: 8,
              }}
            >
              <span style={{ fontSize: 12, fontWeight: 700, color: '#d9b44a' }}>
                {expandedCard.kind === 'suspect'
                  ? 'ENVOLVIDO NO CASO'
                  : expandedCard.kind === 'postit'
                    ? 'NOTA ADESIVA'
                    : expandedCard.kind === 'unknown'
                      ? 'INDIVÍDUO DESCONHECIDO'
                      : expandedCard.kind === 'image'
                        ? 'IMAGEM ANEXADA'
                        : 'EVIDÊNCIA DO CASO'}
              </span>
              <button
                type="button"
                onClick={() => setExpandedCardId(null)}
                className="pp-bevel-btn"
                style={{ padding: '4px 10px', fontSize: 11.5, fontWeight: 700 }}
              >
                FECHAR
              </button>
            </div>

            {expandedCard.sourceId && cluePhotos[expandedCard.sourceId] && (
              <img
                src={cluePhotos[expandedCard.sourceId]}
                alt={`Foto: ${expandedCard.title}`}
                style={{
                  width: '100%',
                  maxWidth: 440,
                  margin: '0 auto',
                  flexShrink: 0,
                  border: '2px solid #575b4f',
                  imageRendering: 'pixelated',
                }}
              />
            )}

            {expandedCard.kind === 'unknown' && (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                {expandedCard.imageUrl ? (
                  <img
                    src={expandedCard.imageUrl}
                    alt={expandedCard.title}
                    style={{
                      width: '100%',
                      maxWidth: 440,
                      maxHeight: '45vh',
                      objectFit: 'contain',
                      border: '2px solid #575b4f',
                      backgroundColor: '#141712',
                      imageRendering: 'pixelated',
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: 170,
                      height: 170,
                      backgroundColor: '#d9d1ba',
                      border: '2px solid #575b4f',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 64,
                      fontWeight: 800,
                      color: '#991b1b',
                    }}
                  >
                    ?
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setPhotoPicker({ mode: 'card', cardId: expandedCard.id })}
                  className="pp-bevel-btn"
                  style={{ padding: '5px 12px', fontSize: 11.5, fontWeight: 700 }}
                >
                  📷 Escolher / Trocar Foto
                </button>
              </div>
            )}

            {expandedCard.kind === 'suspect' && (
              <div
                style={{
                  width: 170,
                  height: 170,
                  margin: '0 auto',
                  border: '2px solid #575b4f',
                }}
              >
                <SuspectPortrait name={expandedCard.title} />
              </div>
            )}

            {expandedCard.kind === 'image' && expandedCard.imageUrl && (
              <img
                src={expandedCard.imageUrl}
                alt={expandedCard.title}
                style={{
                  maxWidth: '100%',
                  maxHeight: '55vh',
                  objectFit: 'contain',
                  border: '2px solid #3f443a',
                  backgroundColor: '#141712',
                  imageRendering: 'pixelated',
                }}
              />
            )}

            {expandedCard.kind === 'postit' ? (
              <textarea
                value={expandedCard.body}
                onChange={(e) =>
                  updateBoardCard(expandedCard.id, { body: e.target.value })
                }
                placeholder="Escreva sua anotação..."
                style={{
                  minHeight: 220,
                  backgroundColor: STICKY_COLORS[expandedCard.color].bg,
                  color: STICKY_COLORS[expandedCard.color].text,
                  border: '2px solid #575b4f',
                  padding: 14,
                  fontFamily: 'monospace',
                  fontSize: 14,
                  lineHeight: 1.5,
                  outline: 'none',
                  resize: 'vertical',
                }}
              />
            ) : (
              <div
                style={{
                  backgroundColor: '#141712',
                  border: '2px solid #3f443a',
                  padding: 14,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ fontSize: 16, fontWeight: 700, color: '#fef08a' }}>
                  {expandedCard.title}
                </div>
                {expandedStatement && (
                  <div style={{ fontSize: 13, lineHeight: 1.55, color: '#e8e2cc' }}>
                    <div style={{ color: '#9ca3af', fontSize: 11.5, marginBottom: 4 }}>
                      {expandedStatement.role} • Depoimento das {expandedStatement.receivedAt}
                    </div>
                    “{expandedStatement.text}”
                  </div>
                )}
                {expandedClue && (
                  <div style={{ fontSize: 13, lineHeight: 1.55, color: '#e8e2cc' }}>
                    {expandedClue.description}
                  </div>
                )}
                {expandedClue?.document && <CluePaper document={expandedClue.document} />}
                <textarea
                  value={expandedCard.body}
                  onChange={(e) =>
                    updateBoardCard(expandedCard.id, { body: e.target.value })
                  }
                  placeholder="Anotação do investigador sobre este item..."
                  style={{
                    minHeight: 120,
                    backgroundColor: '#1d211a',
                    color: '#e6e2d3',
                    border: '1px solid #3f443a',
                    padding: 10,
                    fontFamily: 'monospace',
                    fontSize: 13,
                    lineHeight: 1.5,
                    outline: 'none',
                    resize: 'vertical',
                  }}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Camera Photo Gallery Modal (import new card or assign to ? card) */}
      {photoPicker !== null && (() => {
        const targetCard =
          photoPicker.mode === 'card'
            ? boardCards.find((c) => c.id === photoPicker.cardId) ?? null
            : null;
        if (photoPicker.mode === 'card' && !targetCard) return null;
        const orderedPhotos = [...cameraPhotos].reverse();
        const headerTitle =
          photoPicker.mode === 'new'
            ? `FOTOS DA CÂMERA (${cameraPhotos.length})`
            : 'ESCOLHER FOTO PARA O CARD';
        return (
          <div
            data-board-ui="true"
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 46,
              background: 'rgba(6, 8, 6, 0.88)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 20,
            }}
            onClick={(e) => {
              e.stopPropagation();
              setPhotoPicker(null);
            }}
          >
            <div
              className="pp-panel"
              style={{
                width: '100%',
                maxWidth: 680,
                maxHeight: '86vh',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                color: '#e6e2d3',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                style={{
                  padding: '10px 14px',
                  backgroundColor: '#1a1d18',
                  borderBottom: '2px solid #3f443a',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexShrink: 0,
                }}
              >
                <span style={{ fontSize: 12, fontWeight: 700, color: '#d9b44a' }}>
                  {headerTitle}
                </span>
                <button
                  type="button"
                  onClick={() => setPhotoPicker(null)}
                  className="pp-bevel-btn"
                  style={{ padding: '4px 10px', fontSize: 11.5, fontWeight: 700 }}
                >
                  FECHAR
                </button>
              </div>

              <div
                style={{
                  flex: 1,
                  overflowY: 'auto',
                  padding: 14,
                  minHeight: 160,
                }}
              >
                {orderedPhotos.length === 0 ? (
                  <div
                    style={{
                      border: '1px dashed #575b4f',
                      backgroundColor: '#141712',
                      padding: 24,
                      textAlign: 'center',
                      fontSize: 12.5,
                      lineHeight: 1.55,
                      color: '#cbd5e1',
                    }}
                  >
                    Nenhuma foto tirada ainda.<br />
                    Segure o botão direito do mouse na cena para mirar a câmera e clique com o esquerdo para fotografar.
                  </div>
                ) : (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
                      gap: 10,
                    }}
                  >
                    {orderedPhotos.map((photo) => (
                      <div
                        key={photo.id}
                        style={{
                          position: 'relative',
                          backgroundColor: '#e8e1cc',
                          color: '#1c1a13',
                          border: '2px solid #7d745a',
                          padding: 5,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 4,
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            if (photoPicker.mode === 'new') {
                              const pos = getDropWorldPos();
                              const id = `img_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
                              addBoardCard({
                                id,
                                kind: 'image',
                                title: photo.locationName,
                                body: '',
                                color: 'cream',
                                x: pos.x,
                                y: pos.y,
                                imageUrl: photo.dataUrl,
                              });
                              setSelectedCardId(id);
                            } else {
                              updateBoardCard(photoPicker.cardId, { imageUrl: photo.dataUrl });
                            }
                            setPhotoPicker(null);
                          }}
                          style={{
                            border: 'none',
                            background: 'transparent',
                            padding: 0,
                            cursor: 'pointer',
                            textAlign: 'left',
                            color: 'inherit',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 4,
                          }}
                        >
                          <img
                            src={photo.dataUrl}
                            alt={photo.locationName}
                            style={{
                              width: '100%',
                              aspectRatio: '4 / 3',
                              objectFit: 'cover',
                              border: '1px solid #8c8369',
                              imageRendering: 'pixelated',
                              display: 'block',
                            }}
                          />
                          <span
                            style={{
                              fontSize: 10,
                              fontWeight: 700,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {photo.locationName}
                          </span>
                          <span style={{ fontSize: 9.5, color: '#5c5441' }}>{photo.takenAt}</span>
                        </button>
                        <button
                          type="button"
                          title="Excluir foto"
                          onClick={() => removeCameraPhoto(photo.id)}
                          style={{
                            position: 'absolute',
                            top: 8,
                            right: 8,
                            width: 18,
                            height: 18,
                            border: '1px solid #7f1d1d',
                            backgroundColor: 'rgba(20, 23, 18, 0.85)',
                            color: '#fca5a5',
                            fontSize: 12,
                            fontWeight: 700,
                            lineHeight: 1,
                            cursor: 'pointer',
                            padding: 0,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {photoPicker.mode === 'card' && targetCard?.imageUrl && (
                <div
                  style={{
                    padding: '10px 14px',
                    backgroundColor: '#1a1d18',
                    borderTop: '2px solid #3f443a',
                    display: 'flex',
                    justifyContent: 'flex-end',
                    alignItems: 'center',
                    gap: 10,
                    flexShrink: 0,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      updateBoardCard(photoPicker.cardId, { imageUrl: undefined });
                      setPhotoPicker(null);
                    }}
                    className="pp-bevel-btn"
                    style={{
                      padding: '6px 12px',
                      fontSize: 11.5,
                      fontWeight: 700,
                      color: '#fca5a5',
                    }}
                  >
                    Remover foto
                  </button>
                </div>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
}
