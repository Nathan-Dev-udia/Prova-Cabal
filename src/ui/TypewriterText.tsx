import { useEffect, useState } from 'react';

interface TypewriterTextProps {
  text: string;
  speedMs?: number;
}

/** Reveals narrative text character-by-character; clicking completes immediately. */
export function TypewriterText({ text, speedMs = 18 }: TypewriterTextProps) {
  const [visibleCount, setVisibleCount] = useState(0);

  useEffect(() => {
    setVisibleCount(0);
    if (!text) return;

    const timerId = window.setInterval(() => {
      setVisibleCount((prev) => {
        if (prev >= text.length) {
          window.clearInterval(timerId);
          return prev;
        }
        return prev + 1;
      });
    }, speedMs);

    return () => window.clearInterval(timerId);
  }, [text, speedMs]);

  const isDone = visibleCount >= text.length;

  return (
    <div
      onClick={() => setVisibleCount(text.length)}
      title={isDone ? undefined : 'Clique para exibir o texto completo'}
      style={{
        cursor: isDone ? 'default' : 'pointer',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
        fontSize: 13.5,
        lineHeight: 1.55,
        color: '#e8e2cc',
        minHeight: 44,
      }}
    >
      {text.slice(0, visibleCount)}
      {!isDone && (
        <span
          style={{
            display: 'inline-block',
            width: 8,
            height: 14,
            backgroundColor: '#d9b44a',
            marginLeft: 3,
            verticalAlign: 'middle',
          }}
        />
      )}
    </div>
  );
}
