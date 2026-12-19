import { useGameStore } from '../store/useGameStore';
import { CLUE_CATEGORY_META } from './clueCategories';
import { CluePaper } from './CluePaper';
import { TypewriterText } from './TypewriterText';

/**
 * Anotações do exame, ao lado do objeto. A cena 3D continua visível e recebe o mouse:
 * arrastar gira o objeto, a roda aproxima (ver Inspection.ts).
 */
export function InspectModal() {
  const activeModal = useGameStore((s) => s.activeModal);
  const closeModal = useGameStore((s) => s.closeModal);
  const isBoardOpen = useGameStore((s) => s.isBoardOpen);
  const setBoardOpen = useGameStore((s) => s.setBoardOpen);

  if (activeModal?.type !== 'inspect' || isBoardOpen) return null;

  const meta = activeModal.category ? CLUE_CATEGORY_META[activeModal.category] : null;

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 35, pointerEvents: 'none' }}>
      <div
        style={{
          position: 'absolute',
          right: '3vw',
          top: 0,
          bottom: 0,
          width: 'min(400px, 44vw)',
          display: 'flex',
          alignItems: 'center',
        }}
      >
        <div
          className="pp-panel pp-panel-in"
          style={{
            width: '100%',
            maxHeight: '88vh',
            overflowY: 'auto',
            padding: 16,
            color: '#e6e2d3',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            pointerEvents: 'auto',
          }}
        >
          <div>
            {meta && (
              <div style={{ fontSize: 11.5, fontWeight: 700, color: meta.color, marginBottom: 4 }}>{meta.label}</div>
            )}
            <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, lineHeight: 1.3 }}>{activeModal.title}</h3>
          </div>

          {activeModal.document && <CluePaper document={activeModal.document} />}
          <TypewriterText text={activeModal.description} />

          <button
            type="button"
            onClick={() => setBoardOpen(true)}
            className="pp-bevel-btn"
            style={{
              padding: '9px 14px',
              fontSize: 13,
              fontWeight: 700,
              backgroundColor: '#5c5228',
              color: '#fef08a',
            }}
          >
            Abrir Quadro [Q]
          </button>

          <button
            type="button"
            onClick={closeModal}
            className="pp-bevel-btn"
            style={{ padding: '9px 16px', fontSize: 13, fontWeight: 700 }}
          >
            {activeModal.view === 'hold' ? 'Devolver ao lugar [E]' : 'Afastar [E]'}
          </button>
        </div>
      </div>

      <div
        className="pp-panel-in"
        style={{
          position: 'absolute',
          left: '37%',
          bottom: 20,
          transform: 'translateX(-50%)',
          whiteSpace: 'nowrap',
          padding: '7px 14px',
          borderRadius: 6,
          background: 'rgba(15, 23, 42, 0.8)',
          color: '#e2e8f0',
          fontSize: 13,
        }}
      >
        {activeModal.view === 'hold' ? 'Arraste para girar' : 'Arraste para olhar em volta'} · Roda do mouse para aproximar
      </div>
    </div>
  );
}
