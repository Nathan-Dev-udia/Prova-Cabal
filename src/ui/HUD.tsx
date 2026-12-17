import { useEffect } from 'react';
import { useGameStore, type TimeOfDay } from '../store/useGameStore';
import { Minimap } from './Minimap';

const TIME_OF_DAY_LABELS: Record<TimeOfDay, string> = {
  dusk: 'Entardecer',
  day: 'Dia',
  night: 'Noite',
};

const EMAIL_NOTICE_MS = 6000;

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
  const isBoardOpen = useGameStore((s) => s.isBoardOpen);
  const isMapOpen = useGameStore((s) => s.isMapOpen);
  const activeModal = useGameStore((s) => s.activeModal);
  const isFlashlightOn = useGameStore((s) => s.isFlashlightOn);
  const isMusicMuted = useGameStore((s) => s.isMusicMuted);
  const isDriving = useGameStore((s) => s.isDriving);
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const activeCaseId = useGameStore((s) => s.activeCaseId);
  const requestSwitchCase = useGameStore((s) => s.requestSwitchCase);
  const unreadEmailCount = useGameStore(
    (s) => s.phoneEmails.filter((m) => !m.isRead).length
  );
  const boardCardsCount = useGameStore((s) => s.boardCards.length);
  const toggleNotebook = useGameStore((s) => s.toggleNotebook);
  const toggleBoard = useGameStore((s) => s.toggleBoard);
  const toggleFlashlight = useGameStore((s) => s.toggleFlashlight);
  const toggleMusicMuted = useGameStore((s) => s.toggleMusicMuted);
  const cycleTimeOfDay = useGameStore((s) => s.cycleTimeOfDay);
  const viewMode = useGameStore((s) => s.viewMode);
  const isPointerLocked = useGameStore((s) => s.isPointerLocked);
  const renderLabel = useGameStore((s) => s.renderLabel);
  const isMainMenuOpen = useGameStore((s) => s.isMainMenuOpen);
  const hasStartedGame = useGameStore((s) => s.hasStartedGame);
  const openMainMenu = useGameStore((s) => s.openMainMenu);

  const emailNotice = useGameStore((s) => s.emailNotice);
  const dismissEmailNotice = useGameStore((s) => s.dismissEmailNotice);

  const isOverlayOpen = isMainMenuOpen || isNotebookOpen || isBoardOpen || isMapOpen || activeModal !== null;
  const isFp = viewMode === 'fp';
  const showClickToExplore = isFp && !isPointerLocked && !isOverlayOpen && !isTransitioning;
  const showCrosshair = isFp && isPointerLocked && !isOverlayOpen;

  // O aviso só conta o tempo com a tela livre: e-mails costumam chegar durante um exame
  useEffect(() => {
    if (!emailNotice || isOverlayOpen) return;
    const timerId = window.setTimeout(dismissEmailNotice, EMAIL_NOTICE_MS);
    return () => window.clearTimeout(timerId);
  }, [emailNotice, isOverlayOpen, dismissEmailNotice]);

  if (isMainMenuOpen && !hasStartedGame) return null;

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
        {/* Top-left: Menu button, FPS badge, current scene & HQ Noir time-of-day toggle */}
        <div
          style={{
            position: 'absolute',
            top: 16,
            left: 16,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            pointerEvents: 'auto',
          }}
        >
          <button
            type="button"
            onClick={openMainMenu}
            style={{
              cursor: 'pointer',
              background: 'rgba(15, 23, 42, 0.84)',
              border: '1px solid rgba(148, 163, 184, 0.32)',
              borderRadius: 8,
              padding: '8px 11px',
              backdropFilter: 'blur(6px)',
              fontSize: 13,
              fontWeight: 600,
              color: '#e2e8f0',
            }}
          >
            [Esc] Menu
          </button>

          <div
            style={{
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

          <button
            type="button"
            onClick={cycleTimeOfDay}
            style={{
              cursor: 'pointer',
              background: 'rgba(15, 23, 42, 0.84)',
              border: '1px solid rgba(148, 163, 184, 0.32)',
              borderRadius: 8,
              padding: '8px 12px',
              backdropFilter: 'blur(6px)',
              fontSize: 13,
              fontWeight: 600,
              color:
                timeOfDay === 'day'
                  ? '#fde68a'
                  : timeOfDay === 'night'
                    ? '#93c5fd'
                    : '#fdba74',
            }}
          >
            [T] Clima: {TIME_OF_DAY_LABELS[timeOfDay]}
          </button>

          <div
            style={{
              display: 'flex',
              gap: 4,
              background: 'rgba(15, 23, 42, 0.84)',
              border: '1px solid rgba(148, 163, 184, 0.32)',
              borderRadius: 8,
              padding: 4,
              backdropFilter: 'blur(6px)',
            }}
          >
            {(
              [
                { id: 'case_01', label: 'Caso 01' },
                { id: 'case_02', label: 'Caso 02' },
              ] as const
            ).map((item) => {
              const active = activeCaseId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (!active) requestSwitchCase(item.id);
                  }}
                  style={{
                    cursor: active ? 'default' : 'pointer',
                    border: 'none',
                    borderRadius: 5,
                    padding: '4px 9px',
                    fontSize: 12,
                    fontWeight: 700,
                    background: active ? '#0284c7' : 'transparent',
                    color: active ? '#f8fafc' : '#94a3b8',
                  }}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Top-right: Flashlight + Phone buttons */}
        <div
          style={{
            position: 'absolute',
            top: 16,
            right: 16,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            pointerEvents: 'auto',
          }}
        >
          <button
            type="button"
            onClick={toggleMusicMuted}
            title={isMusicMuted ? 'Ativar música dos locais' : 'Silenciar música dos locais'}
            style={{
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: isMusicMuted
                ? 'rgba(15, 23, 42, 0.72)'
                : 'rgba(15, 23, 42, 0.84)',
              border: isMusicMuted
                ? '1px solid rgba(148, 163, 184, 0.25)'
                : '1px solid rgba(250, 204, 21, 0.4)',
              borderRadius: 8,
              padding: '8px 12px',
              backdropFilter: 'blur(6px)',
              fontSize: 13,
              fontWeight: 600,
              color: isMusicMuted ? '#94a3b8' : '#fde68a',
            }}
          >
            <span>♪ Música: {isMusicMuted ? 'OFF' : 'ON'}</span>
          </button>

          <button
            type="button"
            onClick={toggleFlashlight}
            style={{
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: isFlashlightOn
                ? 'rgba(180, 83, 9, 0.85)'
                : 'rgba(15, 23, 42, 0.84)',
              border: isFlashlightOn
                ? '1px solid rgba(253, 224, 71, 0.85)'
                : '1px solid rgba(148, 163, 184, 0.32)',
              borderRadius: 8,
              padding: '8px 12px',
              backdropFilter: 'blur(6px)',
              fontSize: 13,
              fontWeight: 600,
              color: isFlashlightOn ? '#fef08a' : '#cbd5e1',
            }}
          >
            <span>[F] Lanterna: {isFlashlightOn ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={toggleBoard}
            style={{
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: isBoardOpen
                ? 'rgba(55, 65, 81, 0.92)'
                : 'rgba(15, 23, 42, 0.84)',
              border: '1px solid rgba(125, 211, 252, 0.45)',
              borderRadius: 8,
              padding: '8px 13px',
              backdropFilter: 'blur(6px)',
              fontSize: 13,
              fontWeight: 600,
              color: '#bae6fd',
            }}
          >
            <span>[Q] Quadro</span>
            <span
              style={{
                background: 'rgba(56, 189, 248, 0.2)',
                padding: '2px 7px',
                borderRadius: 999,
                fontSize: 12,
              }}
            >
              {boardCardsCount}
            </span>
          </button>

          <button
            type="button"
            onClick={toggleNotebook}
            style={{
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
            <span>[N] Telefone</span>
            {unreadEmailCount > 0 && (
              <span
                style={{
                  background: 'rgba(220, 38, 38, 0.85)',
                  color: '#ffffff',
                  padding: '2px 7px',
                  borderRadius: 999,
                  fontSize: 12,
                }}
              >
                ✉ {unreadEmailCount}
              </span>
            )}
          </button>
        </div>

        {/* Aviso de e-mail novo */}
        {emailNotice && !isOverlayOpen && (
          <div
            role="status"
            style={{
              position: 'absolute',
              top: 66,
              right: 16,
              maxWidth: 340,
              background: 'rgba(15, 23, 42, 0.92)',
              border: '1px solid rgba(250, 204, 21, 0.5)',
              borderRadius: 8,
              padding: '10px 14px',
              fontSize: 13,
            }}
          >
            <div style={{ color: '#fef08a', fontWeight: 700 }}>✉ Novo e-mail no telefone [N]</div>
            <div style={{ marginTop: 3 }}>{emailNotice.subject}</div>
            <div style={{ marginTop: 2, color: '#94a3b8', fontSize: 12 }}>{emailNotice.sender}</div>
          </div>
        )}

        {/* Center: crosshair (first person) */}
        {showCrosshair && (
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              width: interactionPrompt ? 8 : 4,
              height: interactionPrompt ? 8 : 4,
              transform: 'translate(-50%, -50%)',
              borderRadius: '50%',
              background: interactionPrompt ? '#fef08a' : 'rgba(241, 245, 249, 0.75)',
              boxShadow: '0 0 0 1px rgba(2, 6, 23, 0.7)',
            }}
          />
        )}

        {/* Center: click to capture the mouse (first person) */}
        {showClickToExplore && (
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              background: 'rgba(15, 23, 42, 0.86)',
              border: '1px solid rgba(250, 204, 21, 0.5)',
              borderRadius: 8,
              padding: '14px 22px',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: 16, fontWeight: 700, color: '#fef08a' }}>
              Clique para explorar
            </div>
            <div style={{ fontSize: 12, color: '#cbd5e1', marginTop: 6 }}>
              Mouse: olhar · WASD: andar · Shift: correr · E: examinar · Esc: soltar o mouse
            </div>
          </div>
        )}

        {/* Interaction prompt: near the crosshair in first person, bottom-center otherwise */}
        {!isOverlayOpen && interactionPrompt && (
          <div
            style={{
              position: 'absolute',
              ...(isFp ? { top: 'calc(50% + 22px)' } : { bottom: 64 }),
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
            visibility: isOverlayOpen ? 'hidden' : 'visible',
          }}
        >
          {isFp
            ? 'Mouse: Olhar · WASD: Andar · E: Examinar'
            : isDriving
              ? 'WASD: Dirigir · Espaço: Freio de mão · Roda: Zoom · E: Sair do carro · M: Mapa'
              : 'WASD: Andar · Shift: Correr · Z/C: Girar câmera · Roda: Zoom · E: Entrar / Dirigir · M: Mapa'}
          {` · F: Lanterna · T: Clima · N: Telefone · Q: Quadro · V/B: Render (${renderLabel})`}
        </div>

        {/* Bottom-right: Street minimap */}
        {!isFp && !isOverlayOpen && <Minimap />}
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
