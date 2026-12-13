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

  return (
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

      {/* Bottom-center: Interaction prompt placeholder */}
      {interactionPrompt && (
        <div
          style={{
            position: 'absolute',
            bottom: 64,
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'rgba(15, 23, 42, 0.85)',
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
        WASD / Setas: Mover
      </div>
    </div>
  );
}
