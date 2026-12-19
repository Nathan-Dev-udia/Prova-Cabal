import { useEffect, useState } from 'react';
import { useGameStore, type EquippedTool, type TimeOfDay } from '../store/useGameStore';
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
  const equippedTool = useGameStore((s) => s.equippedTool);
  const setEquippedTool = useGameStore((s) => s.setEquippedTool);
  const isCameraAiming = useGameStore((s) => s.isCameraAiming);
  const isCameraViewfinderReady = useGameStore((s) => s.isCameraViewfinderReady);
  const cameraFlashSeq = useGameStore((s) => s.cameraFlashSeq);
  const cameraPhotosCount = useGameStore((s) => s.cameraPhotos.length);
  const isMusicMuted = useGameStore((s) => s.isMusicMuted);
  const isDriving = useGameStore((s) => s.isDriving);
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const unreadEmailCount = useGameStore(
    (s) => s.phoneEmails.filter((m) => !m.isRead).length
  );
  const unreadSmsCount = useGameStore(
    (s) => s.phoneSms.filter((m) => !m.isRead).length
  );
  const unreadPhoneCount = unreadEmailCount + unreadSmsCount;
  const boardCardsCount = useGameStore((s) => s.boardCards.length);
  const toggleNotebook = useGameStore((s) => s.toggleNotebook);
  const toggleBoard = useGameStore((s) => s.toggleBoard);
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
  const smsNotice = useGameStore((s) => s.smsNotice);
  const dismissSmsNotice = useGameStore((s) => s.dismissSmsNotice);

  const isOverlayOpen = isMainMenuOpen || isNotebookOpen || isBoardOpen || isMapOpen || activeModal !== null;
  const isFp = viewMode === 'fp';
  const showClickToExplore = isFp && !isPointerLocked && !isOverlayOpen && !isTransitioning;
  const showCrosshair = isFp && isPointerLocked && !isOverlayOpen && !isCameraAiming;

  const [isFlashing, setIsFlashing] = useState(false);
  const [showPhotoSaved, setShowPhotoSaved] = useState(false);

  useEffect(() => {
    if (cameraFlashSeq === 0) return;
    setIsFlashing(true);
    setShowPhotoSaved(true);
    const flashTimer = window.setTimeout(() => setIsFlashing(false), 160);
    const badgeTimer = window.setTimeout(() => setShowPhotoSaved(false), 1800);
    return () => {
      window.clearTimeout(flashTimer);
      window.clearTimeout(badgeTimer);
    };
  }, [cameraFlashSeq]);

  // O aviso só conta o tempo com a tela livre: e-mails costumam chegar durante um exame
  useEffect(() => {
    if (!emailNotice || isOverlayOpen) return;
    const timerId = window.setTimeout(dismissEmailNotice, EMAIL_NOTICE_MS);
    return () => window.clearTimeout(timerId);
  }, [emailNotice, isOverlayOpen, dismissEmailNotice]);

  useEffect(() => {
    if (!smsNotice || isOverlayOpen) return;
    const timerId = window.setTimeout(dismissSmsNotice, 9000);
    return () => window.clearTimeout(timerId);
  }, [smsNotice, isOverlayOpen, dismissSmsNotice]);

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
            {unreadPhoneCount > 0 && (
              <span
                style={{
                  background: 'rgba(220, 38, 38, 0.85)',
                  color: '#ffffff',
                  padding: '2px 7px',
                  borderRadius: 999,
                  fontSize: 12,
                }}
              >
                {unreadSmsCount > 0 ? '💬' : '✉'} {unreadPhoneCount}
              </span>
            )}
          </button>
        </div>

        {/* Aviso de SMS novo */}
        {smsNotice && !isOverlayOpen && (
          <div
            role="status"
            style={{
              position: 'absolute',
              top: 66,
              right: 16,
              maxWidth: 360,
              background: 'rgba(15, 23, 42, 0.94)',
              border:
                smsNotice.kind === 'mission'
                  ? '1px solid rgba(249, 115, 22, 0.7)'
                  : '1px solid rgba(74, 222, 128, 0.6)',
              borderRadius: 8,
              padding: '10px 14px',
              fontSize: 13,
            }}
          >
            <div
              style={{
                color: smsNotice.kind === 'mission' ? '#fb923c' : '#86efac',
                fontWeight: 700,
              }}
            >
              {smsNotice.kind === 'mission'
                ? '💬 Nova missão por SMS [N]'
                : '💬 Novo SMS no telefone [N]'}
            </div>
            <div style={{ marginTop: 3, color: '#fef08a', fontWeight: 700, fontSize: 12 }}>
              {smsNotice.address}
            </div>
            <div style={{ marginTop: 3, color: '#cbd5e1', fontSize: 12, lineHeight: 1.4 }}>
              {smsNotice.preview.length > 120
                ? `${smsNotice.preview.slice(0, 120)}…`
                : smsNotice.preview}
            </div>
          </div>
        )}

        {/* Aviso de e-mail novo */}
        {emailNotice && !smsNotice && !isOverlayOpen && (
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

        {/* Camera viewfinder overlay (once raise-to-face animation completes) */}
        {isCameraViewfinderReady && !isOverlayOpen && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              pointerEvents: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                position: 'relative',
                height: '100vh',
                aspectRatio: '4 / 3',
                maxWidth: '100vw',
                boxShadow: '0 0 0 100vmax rgba(2, 6, 23, 0.58)',
                border: '1px solid rgba(254, 240, 138, 0.25)',
              }}
            >
              {/* Corner brackets */}
              <div style={{ position: 'absolute', top: 18, left: 18, width: 28, height: 28, borderTop: '2.5px solid #fef08a', borderLeft: '2.5px solid #fef08a' }} />
              <div style={{ position: 'absolute', top: 18, right: 18, width: 28, height: 28, borderTop: '2.5px solid #fef08a', borderRight: '2.5px solid #fef08a' }} />
              <div style={{ position: 'absolute', bottom: 18, left: 18, width: 28, height: 28, borderBottom: '2.5px solid #fef08a', borderLeft: '2.5px solid #fef08a' }} />
              <div style={{ position: 'absolute', bottom: 18, right: 18, width: 28, height: 28, borderBottom: '2.5px solid #fef08a', borderRight: '2.5px solid #fef08a' }} />

              {/* Center focus reticle */}
              <div style={{ position: 'absolute', top: '50%', left: '50%', width: 32, height: 32, transform: 'translate(-50%, -50%)', border: '1px solid rgba(254, 240, 138, 0.65)' }} />
              <div style={{ position: 'absolute', top: '50%', left: '50%', width: 4, height: 4, transform: 'translate(-50%, -50%)', borderRadius: '50%', background: '#fef08a' }} />

              {/* Top-left camera badge */}
              <div
                style={{
                  position: 'absolute',
                  top: 26,
                  left: 56,
                  background: 'rgba(15, 23, 42, 0.78)',
                  border: '1px solid rgba(254, 240, 138, 0.45)',
                  borderRadius: 4,
                  padding: '3px 8px',
                  fontSize: 11.5,
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  color: '#fef08a',
                }}
              >
                {`📷 CÂMERA · ${cameraPhotosCount} FOTOS`}
              </div>

              {/* Bottom hint */}
              <div
                style={{
                  position: 'absolute',
                  bottom: 26,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  whiteSpace: 'nowrap',
                  background: 'rgba(15, 23, 42, 0.8)',
                  border: '1px solid rgba(254, 240, 138, 0.35)',
                  borderRadius: 6,
                  padding: '5px 12px',
                  fontSize: 12,
                  color: '#e2e8f0',
                }}
              >
                Clique esquerdo: Fotografar · Solte botão direito: Sair
              </div>
            </div>
          </div>
        )}

        {/* Saved photo toast */}
        {showPhotoSaved && !isOverlayOpen && (
          <div
            role="status"
            style={{
              position: 'absolute',
              top: 66,
              left: '50%',
              transform: 'translateX(-50%)',
              background: 'rgba(15, 23, 42, 0.9)',
              border: '1px solid rgba(134, 239, 172, 0.65)',
              borderRadius: 6,
              padding: '6px 14px',
              fontSize: 12.5,
              fontWeight: 700,
              color: '#86efac',
              whiteSpace: 'nowrap',
            }}
          >
            {`📷 Foto salva (${cameraPhotosCount})`}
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
        {!isOverlayOpen && !isCameraAiming && interactionPrompt && (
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

        {/* First-person item hotbar */}
        {isFp && !isOverlayOpen && !isCameraViewfinderReady && (
          <div
            style={{
              position: 'absolute',
              bottom: 52,
              left: '50%',
              transform: 'translateX(-50%)',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: 6,
              borderRadius: 10,
              background: 'rgba(15, 23, 42, 0.8)',
              border: '1px solid rgba(148, 163, 184, 0.28)',
              backdropFilter: 'blur(6px)',
              pointerEvents: 'auto',
            }}
          >
            {(
              [
                { id: 'none', key: '1', icon: '✋', label: 'Mãos' },
                { id: 'flashlight', key: '2', icon: '🔦', label: 'Lanterna' },
                { id: 'camera', key: '3', icon: '📷', label: 'Câmera' },
                { id: 'blacklight', key: '4', icon: '🟣', label: 'Luz Negra' },
              ] as const satisfies readonly { id: EquippedTool; key: string; icon: string; label: string }[]
            ).map((slot) => {
              const active = equippedTool === slot.id;
              const isBlacklight = slot.id === 'blacklight';
              const isLightTool = slot.id === 'flashlight' || slot.id === 'blacklight';
              const isLightOff = active && isLightTool && !isFlashlightOn;
              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => setEquippedTool(slot.id)}
                  style={{
                    cursor: 'pointer',
                    position: 'relative',
                    minWidth: 74,
                    padding: '6px 10px 5px',
                    borderRadius: 7,
                    border: active
                      ? isLightOff
                        ? '1.5px solid rgba(148, 163, 184, 0.6)'
                        : isBlacklight
                          ? '1.5px solid #c084fc'
                          : '1.5px solid #fef08a'
                      : '1px solid rgba(148, 163, 184, 0.25)',
                    background: active
                      ? isLightOff
                        ? 'rgba(30, 41, 59, 0.72)'
                        : isBlacklight
                          ? 'rgba(109, 40, 217, 0.42)'
                          : 'rgba(92, 82, 40, 0.65)'
                      : 'rgba(15, 23, 42, 0.55)',
                    color: active
                      ? isLightOff
                        ? '#94a3b8'
                        : isBlacklight
                          ? '#e9d5ff'
                          : '#fef08a'
                      : '#cbd5e1',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 2,
                  }}
                >
                  <span
                    style={{
                      position: 'absolute',
                      top: 2,
                      left: 5,
                      fontSize: 10,
                      fontWeight: 700,
                      opacity: active ? 1 : 0.6,
                    }}
                  >
                    {slot.key}
                  </span>
                  {isLightOff && (
                    <span
                      style={{
                        position: 'absolute',
                        top: 2,
                        right: 4,
                        fontSize: 8.5,
                        fontWeight: 700,
                        color: '#94a3b8',
                      }}
                    >
                      OFF
                    </span>
                  )}
                  <span style={{ fontSize: 16, lineHeight: 1.1 }}>{slot.icon}</span>
                  <span style={{ fontSize: 10.5, fontWeight: 700, whiteSpace: 'nowrap' }}>
                    {slot.label}
                  </span>
                </button>
              );
            })}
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
            ? `Mouse: Olhar · WASD: Andar · E: Examinar · 1-4 / Roda: Itens${
                equippedTool === 'camera'
                  ? ' · Botão Dir.: Mirar'
                  : equippedTool === 'flashlight' || equippedTool === 'blacklight'
                    ? ' · Clique: Ligar/Desligar'
                    : ''
              }`
            : isDriving
              ? 'WASD: Dirigir · Espaço: Freio de mão · Roda: Zoom · E: Sair do carro · M: Mapa · Botão Dir.: Câmera'
              : 'WASD: Andar · Shift: Correr · Z/C: Girar câmera · Roda: Zoom · E: Entrar / Dirigir · M: Mapa · Botão Dir.: Câmera'}
          {` · T: Clima · N: Telefone · Q: Quadro · V/B: Render (${renderLabel})`}
        </div>

        {/* Bottom-right: Street minimap */}
        {!isFp && !isOverlayOpen && <Minimap />}
      </div>

      {/* Camera shutter flash overlay */}
      <div
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 45,
          backgroundColor: '#ffffff',
          opacity: isFlashing ? 0.72 : 0,
          transition: 'opacity 160ms ease-out',
          pointerEvents: 'none',
        }}
      />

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
