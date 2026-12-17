import { useEffect, useRef } from 'react';
import { Engine } from './game/Engine';
import { AlarmModal } from './ui/AlarmModal';
import { CctvModal } from './ui/CctvModal';
import { FullMapModal } from './ui/FullMapModal';
import { HUD } from './ui/HUD';
import { InspectModal } from './ui/InspectModal';
import { InvestigationBoard } from './ui/InvestigationBoard';
import { MainMenu } from './ui/MainMenu';
import { Notebook } from './ui/Notebook';
import { PcModal } from './ui/PcModal';
import { WarrantForm } from './ui/WarrantForm';

export function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const engine = new Engine(container);
    return () => {
      engine.dispose();
    };
  }, []);

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh' }}>
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
      <HUD />
      <MainMenu />
      <Notebook />
      <InvestigationBoard />
      <FullMapModal />
      <InspectModal />
      <AlarmModal />
      <CctvModal />
      <PcModal />
      <WarrantForm />
    </div>
  );
}

export default App;
