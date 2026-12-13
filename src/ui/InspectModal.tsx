import { useGameStore } from '../store/useGameStore';
import { CLUE_CATEGORY_META } from './clueCategories';
import { InspectIllustration } from './scenes/InspectIllustration';
import { TypewriterText } from './TypewriterText';

export function InspectModal() {
  const activeModal = useGameStore((s) => s.activeModal);
  const closeModal = useGameStore((s) => s.closeModal);

  if (activeModal?.type !== 'inspect') return null;

  const meta = activeModal.category ? CLUE_CATEGORY_META[activeModal.category] : null;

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
          width: '92vw',
          maxWidth: 1020,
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
        {/* Top bureaucratic header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            paddingBottom: 10,
            borderBottom: '2px solid #3f443a',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                backgroundColor: '#151813',
                color: '#d9b44a',
                padding: '4px 10px',
                fontSize: 11.5,
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
              }}
            >
              EVIDÊNCIA / LUPA
            </span>
            <h3
              style={{
                margin: 0,
                fontSize: 16,
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              {activeModal.title}
            </h3>
          </div>

          {meta && (
            <span
              style={{
                fontSize: 11.5,
                fontWeight: 700,
                padding: '4px 10px',
                border: `1px solid ${meta.color}`,
                background: meta.bg,
                color: meta.color,
                textTransform: 'uppercase',
                flexShrink: 0,
              }}
            >
              {meta.label}
            </span>
          )}
        </div>

        {/* Large Close-up pixel-art viewport */}
        <div style={{ width: '100%', maxWidth: 820, margin: '0 auto' }}>
          <InspectIllustration kind={activeModal.objectKind} />
        </div>

        {/* Bottom typewriter narrative strip */}
        <div
          style={{
            backgroundColor: '#141712',
            border: '2px solid #3f443a',
            padding: '12px 16px',
          }}
        >
          <TypewriterText text={activeModal.description} />
        </div>

        {/* Footer stamp + close button */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          {activeModal.isClueSaved ? (
            <span
              style={{
                border: '2px solid #4ade80',
                color: '#4ade80',
                padding: '4px 10px',
                fontSize: 11.5,
                fontWeight: 700,
                letterSpacing: '0.08em',
              }}
            >
              [ REGISTRADO NO TELEFONE ]
            </span>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={closeModal}
            className="pp-bevel-btn"
            style={{
              padding: '7px 16px',
              fontSize: 12.5,
              fontWeight: 700,
              textTransform: 'uppercase',
            }}
          >
            Fechar [Esc]
          </button>
        </div>
      </div>
    </div>
  );
}
