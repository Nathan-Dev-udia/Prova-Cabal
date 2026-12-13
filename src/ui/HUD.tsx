import { useGameStore } from '../store/useGameStore';

function getFpsColor(fps: number): string {
  if (fps >= 50) return '#4ade80';
  if (fps >= 30) return '#facc15';
  return '#f87171';
}

export function HUD() {
  const fps = useGameStore((s) => s.fps);
  const sceneName = useGameStore((s) => s.sceneName);
  const interactionPrompt = useGameStore((s) => s.interactionPrompt);
  const isTransitioning = useGameStore((s) => s.isTransitioning);
  const isNotebookOpen = useGameStore((s) => s.isNotebookOpen);
  const collectedCount = useGameStore((s) => s.collectedClues.length);
  const totalClues = useGameStore((s) => s.totalClues);
  const recentClue = useGameStore((s) => s.recentClue);
  const inspectionNotice = useGameStore((s) => s.inspectionNotice);
  const toggleNotebook = useGameStore((s) => s.toggleNotebook);
  const clearRecentClue = useGameStore((s) => s.clearRecentClue);

  return (
    <>
      <div
        style={{
          position: 'fixed',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 10,
          color: '#f1f5f9',
        }}
      >
        {/* Top-left: FPS badge & current scene */}
        <div
          style={{
            position: 'absolute',
            top: 16,
            left: 16,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            background: 'rgba(15, 23, 42, 0.78)',
            border: '1px solid rgba(148, 163, 184, 0.25)',
            borderRadius: 8,
            padding: '8px 12px',
            backdropFilter: 'blur(6px)',
            fontSize: 13,
          }}
        >
          <span
            style={{
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              fontWeight: 700,
              color: getFpsColor(fps),
            }}
          >
            {fps} FPS
          </span>
          <span style={{ opacity: 0.35 }}>|</span>
          <span style={{ fontWeight: 500, letterSpacing: '0.02em' }}>
            {sceneName}
          </span>
        </div>

        {/* Top-right: Notebook button */}
        <button
          type="button"
          onClick={toggleNotebook}
          style={{
            position: 'absolute',
            top: 16,
            right: 16,
            pointerEvents: 'auto',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: 'rgba(15, 23, 42, 0.84)',
            border: '1px solid rgba(250, 204, 21, 0.4)',
            borderRadius: 8,
            padding: '8px 14px',
            backdropFilter: 'blur(6px)',
            fontSize: 13,
            fontWeight: 600,
            color: '#fef08a',
          }}
        >
          <span>[N] Caderno</span>
          <span
            style={{
              background: 'rgba(250, 204, 21, 0.2)',
              padding: '2px 7px',
              borderRadius: 999,
              fontSize: 12,
            }}
          >
            {collectedCount}/{totalClues}
          </span>
        </button>

        {/* Clue Examined / Notice card */}
        {!isNotebookOpen && (recentClue || inspectionNotice) && (
          <div
            onClick={clearRecentClue}
            style={{
              position: 'absolute',
              top: 72,
              right: 16,
              width: 340,
              pointerEvents: 'auto',
              cursor: 'pointer',
              background: 'rgba(15, 23, 42, 0.92)',
              border: recentClue
                ? '1px solid rgba(250, 204, 21, 0.5)'
                : '1px solid rgba(148, 163, 184, 0.3)',
              borderRadius: 10,
              padding: '14px 16px',
              boxShadow: '0 12px 30px rgba(0, 0, 0, 0.45)',
            }}
          >
            {recentClue ? (
              <>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.07em',
                    color: '#facc15',
                    marginBottom: 4,
                  }}
                >
                  Pista Registrada no Caderno
                </div>
                <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>
                  {recentClue.title}
                </div>
                <div style={{ fontSize: 13, lineHeight: 1.45, color: '#cbd5e1' }}>
                  {recentClue.description}
                </div>
                <div style={{ marginTop: 8, fontSize: 11, color: '#94a3b8' }}>
                  Clique ou pressione [Esc] para fechar
                </div>
              </>
            ) : (
              <>
                <div style={{ fontSize: 13, lineHeight: 1.45, color: '#cbd5e1' }}>
                  {inspectionNotice}
                </div>
                <div style={{ marginTop: 6, fontSize: 11, color: '#94a3b8' }}>
                  Clique ou pressione [Esc] para fechar
                </div>
              </>
            )}
          </div>
        )}

        {/* Bottom-center: Interaction prompt */}
        {!isNotebookOpen && interactionPrompt && (
          <div
            style={{
              position: 'absolute',
              bottom: 64,
              left: '50%',
              transform: 'translateX(-50%)',
              background: 'rgba(15, 23, 42, 0.88)',
              border: '1px solid rgba(250, 204, 21, 0.5)',
              borderRadius: 8,
              padding: '8px 16px',
              fontSize: 14,
              fontWeight: 600,
              color: '#fef08a',
            }}
          >
            {interactionPrompt}
          </div>
        )}

        {/* Bottom-left: Subtle controls hint */}
        <div
          style={{
            position: 'absolute',
            bottom: 16,
            left: 16,
            background: 'rgba(15, 23, 42, 0.68)',
            border: '1px solid rgba(148, 163, 184, 0.2)',
            borderRadius: 6,
            padding: '6px 10px',
            fontSize: 12,
            color: '#cbd5e1',
          }}
        >
          WASD / Setas: Mover · E: Interagir · N: Caderno
        </div>
      </div>

      {/* Full-screen scene transition fade overlay */}
      <div
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 50,
          backgroundColor: '#020617',
          opacity: isTransitioning ? 1 : 0,
          transition: 'opacity 220ms ease',
          pointerEvents: isTransitioning ? 'auto' : 'none',
        }}
      />
    </>
  );
}
