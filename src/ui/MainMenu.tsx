import { useGameStore } from '../store/useGameStore';

interface SliderRowProps {
  label: string;
  valueLabel: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
}

function SliderRow({ label, valueLabel, min, max, step, value, onChange }: SliderRowProps) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: '#e6e2d3' }}>
        <span>{label}</span>
        <span style={{ color: '#facc15', fontWeight: 700 }}>{valueLabel}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ width: '100%', accentColor: '#facc15', cursor: 'pointer' }}
      />
    </label>
  );
}

export function MainMenu() {
  const isMainMenuOpen = useGameStore((s) => s.isMainMenuOpen);
  const hasStartedGame = useGameStore((s) => s.hasStartedGame);
  const isOptionsOpen = useGameStore((s) => s.isOptionsOpen);
  const brightness = useGameStore((s) => s.brightness);
  const masterVolume = useGameStore((s) => s.masterVolume);
  const musicVolume = useGameStore((s) => s.musicVolume);
  const sfxVolume = useGameStore((s) => s.sfxVolume);

  const startGame = useGameStore((s) => s.startGame);
  const closeMainMenu = useGameStore((s) => s.closeMainMenu);
  const setOptionsOpen = useGameStore((s) => s.setOptionsOpen);
  const setBrightness = useGameStore((s) => s.setBrightness);
  const setMasterVolume = useGameStore((s) => s.setMasterVolume);
  const setMusicVolume = useGameStore((s) => s.setMusicVolume);
  const setSfxVolume = useGameStore((s) => s.setSfxVolume);
  const resetOptions = useGameStore((s) => s.resetOptions);

  if (!isMainMenuOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
        background: hasStartedGame
          ? 'rgba(8, 12, 18, 0.58)'
          : 'radial-gradient(circle at 50% 42%, rgba(12, 18, 28, 0.35), rgba(6, 9, 15, 0.78))',
        backdropFilter: hasStartedGame ? 'blur(2px)' : 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        pointerEvents: 'auto',
      }}
    >
      <div
        className="pp-panel"
        style={{
          width: 'min(92vw, 440px)',
          padding: '26px 24px',
          color: '#e6e2d3',
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
        }}
      >
        {/* Cabeçalho do Menu */}
        <div style={{ borderBottom: '2px solid #43483c', paddingBottom: 14, textAlign: 'center' }}>
          <div style={{ fontSize: 11, letterSpacing: '0.18em', color: '#facc15', fontWeight: 700 }}>
            INVESTIGAÇÃO POLICIAL • 2010
          </div>
          <h1
            style={{
              margin: '6px 0 4px',
              fontSize: 30,
              letterSpacing: '0.1em',
              color: '#f8fafc',
              textShadow: '0 3px 0 #151813',
            }}
          >
            PROVA CABAL
          </h1>
          <div style={{ fontSize: 12, color: '#9ca3af' }}>
            {isOptionsOpen ? 'Ajustes de Vídeo e Áudio' : hasStartedGame ? 'Jogo Pausado' : 'Rua das Acácias • 2ª DP'}
          </div>
        </div>

        {isOptionsOpen ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <SliderRow
              label="Brilho do Jogo"
              valueLabel={`${Math.round(brightness * 100)}%`}
              min={0.6}
              max={1.5}
              step={0.05}
              value={brightness}
              onChange={setBrightness}
            />
            <SliderRow
              label="Volume Geral"
              valueLabel={`${Math.round(masterVolume * 100)}%`}
              min={0}
              max={1}
              step={0.05}
              value={masterVolume}
              onChange={setMasterVolume}
            />
            <SliderRow
              label="Volume da Música (Locais)"
              valueLabel={`${Math.round(musicVolume * 100)}%`}
              min={0}
              max={1}
              step={0.05}
              value={musicVolume}
              onChange={setMusicVolume}
            />
            <SliderRow
              label="Volume Ambiente e Carro (Chuva / Motor)"
              valueLabel={`${Math.round(sfxVolume * 100)}%`}
              min={0}
              max={1}
              step={0.05}
              value={sfxVolume}
              onChange={setSfxVolume}
            />

            <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
              <button
                type="button"
                onClick={resetOptions}
                className="pp-bevel-btn"
                style={{ flex: 1, padding: '10px 12px', fontSize: 12, fontWeight: 700, color: '#cbd5e1' }}
              >
                Padrão
              </button>
              <button
                type="button"
                onClick={() => setOptionsOpen(false)}
                className="pp-bevel-btn"
                style={{
                  flex: 2,
                  padding: '10px 14px',
                  fontSize: 13,
                  fontWeight: 700,
                  backgroundColor: '#2f4534',
                  color: '#ecfdf5',
                }}
              >
                Voltar
              </button>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button
              type="button"
              onClick={hasStartedGame ? closeMainMenu : startGame}
              className="pp-bevel-btn"
              style={{
                padding: '13px 16px',
                fontSize: 15,
                fontWeight: 700,
                letterSpacing: '0.08em',
                backgroundColor: '#2f4534',
                color: '#fef08a',
              }}
            >
              {hasStartedGame ? 'CONTINUAR' : 'COMEÇAR'}
            </button>

            <button
              type="button"
              onClick={() => setOptionsOpen(true)}
              className="pp-bevel-btn"
              style={{
                padding: '12px 16px',
                fontSize: 14,
                fontWeight: 700,
                letterSpacing: '0.08em',
              }}
            >
              OPÇÕES
            </button>

            <div
              style={{
                marginTop: 6,
                padding: '10px 12px',
                backgroundColor: '#1b1f19',
                border: '1px solid #3f443a',
                fontSize: 11.5,
                lineHeight: 1.5,
                color: '#b5b8aa',
              }}
            >
              <div>• Na rua: <strong style={{ color: '#e6e2d3' }}>WASD</strong> andar/dirigir · <strong style={{ color: '#e6e2d3' }}>E</strong> entrar no carro/local</div>
              <div>• Investigação: <strong style={{ color: '#e6e2d3' }}>N</strong> Telefone · <strong style={{ color: '#e6e2d3' }}>Q</strong> Quadro · <strong style={{ color: '#e6e2d3' }}>M</strong> Mapa · <strong style={{ color: '#e6e2d3' }}>Esc</strong> Menu</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
