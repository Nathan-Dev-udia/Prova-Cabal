import type { ClueDocument } from '../game/caseTypes';

/** Papel ou visor transcrito de uma pista, legível no exame e no quadro. */
export function CluePaper({ document }: { document: ClueDocument }) {
  return (
    <div
      style={{
        backgroundColor: '#efe8d2',
        color: '#1c1a13',
        border: '2px solid #8c8369',
        padding: '12px 16px',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
        fontSize: 13.5,
        lineHeight: 1.5,
      }}
    >
      <div style={{ fontWeight: 700, borderBottom: '2px solid #7c7358', paddingBottom: 5, marginBottom: 4 }}>
        {document.heading}
      </div>
      {document.lines.map((line) => (
        <div key={line} style={{ padding: '5px 0', borderBottom: '1px dashed #b8af96' }}>
          {line}
        </div>
      ))}
    </div>
  );
}
