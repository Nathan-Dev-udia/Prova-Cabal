import { useEffect, useRef } from 'react';
import { Engine } from './game/Engine';
import { HUD } from './ui/HUD';
import { Notebook } from './ui/Notebook';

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
      <Notebook />
    </div>
  );
}

export default App;
