import { useState } from 'react';
import type { ClueCategory } from '../game/caseTypes';
import { useGameStore } from '../store/useGameStore';

type NotebookTab = 'clues' | 'statements';

const CATEGORY_META: Record<ClueCategory, { label: string; bg: string; color: string }> = {
  physical: { label: 'Prova Física', bg: 'rgba(234, 179, 8, 0.16)', color: '#fde047' },
  document: { label: 'Documento', bg: 'rgba(56, 189, 248, 0.16)', color: '#7dd3fc' },
  observation: { label: 'Observação', bg: 'rgba(74, 222, 128, 0.16)', color: '#86efac' },
};

export function Notebook() {
  const isNotebookOpen = useGameStore((s) => s.isNotebookOpen);
  const caseTitle = useGameStore((s) => s.caseTitle);
  const caseSummary = useGameStore((s) => s.caseSummary);
  const collectedClues = useGameStore((s) => s.collectedClues);
  const totalClues = useGameStore((s) => s.totalClues);
  const statements = useGameStore((s) => s.statements);
  const setNotebookOpen = useGameStore((s) => s.setNotebookOpen);

  const [activeTab, setActiveTab] = useState<NotebookTab>('clues');

  if (!isNotebookOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 30,
        background: 'rgba(2, 6, 23, 0.72)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        pointerEvents: 'auto',
      }}
      onClick={() => setNotebookOpen(false)}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 720,
          maxHeight: '82vh',
          display: 'flex',
          flexDirection: 'column',
          background: '#0f172a',
          border: '1px solid rgba(148, 163, 184, 0.3)',
          borderRadius: 12,
          color: '#f1f5f9',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.6)',
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: '18px 22px',
            borderBottom: '1px solid rgba(148, 163, 184, 0.2)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 16,
          }}
        >
          <div>
            <div
              style={{
                fontSize: 11,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: '#facc15',
                fontWeight: 700,
                marginBottom: 4,
              }}
            >
              Caderno de Investigação
            </div>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>{caseTitle}</h2>
            <p
              style={{
                margin: '6px 0 0',
                fontSize: 13,
                lineHeight: 1.45,
                color: '#94a3b8',
              }}
            >
              {caseSummary}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setNotebookOpen(false)}
            style={{
              background: 'rgba(148, 163, 184, 0.14)',
              border: '1px solid rgba(148, 163, 184, 0.28)',
              color: '#e2e8f0',
              borderRadius: 6,
              padding: '6px 10px',
              fontSize: 12,
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            Fechar [Esc / N]
          </button>
        </div>

        {/* Tabs */}
        <div
          style={{
            display: 'flex',
            gap: 8,
            padding: '12px 22px',
            borderBottom: '1px solid rgba(148, 163, 184, 0.16)',
            background: 'rgba(15, 23, 42, 0.6)',
          }}
        >
          <button
            type="button"
            onClick={() => setActiveTab('clues')}
            style={{
              padding: '7px 14px',
              borderRadius: 6,
              border: '1px solid',
              borderColor:
                activeTab === 'clues'
                  ? 'rgba(250, 204, 21, 0.6)'
                  : 'rgba(148, 163, 184, 0.2)',
              background:
                activeTab === 'clues' ? 'rgba(250, 204, 21, 0.15)' : 'transparent',
              color: activeTab === 'clues' ? '#fef08a' : '#cbd5e1',
              fontWeight: 600,
              fontSize: 13,
              cursor: 'pointer',
            }}
          >
            Pistas ({collectedClues.length}/{totalClues})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('statements')}
            style={{
              padding: '7px 14px',
              borderRadius: 6,
              border: '1px solid',
              borderColor:
                activeTab === 'statements'
                  ? 'rgba(56, 189, 248, 0.6)'
                  : 'rgba(148, 163, 184, 0.2)',
              background:
                activeTab === 'statements' ? 'rgba(56, 189, 248, 0.15)' : 'transparent',
              color: activeTab === 'statements' ? '#bae6fd' : '#cbd5e1',
              fontWeight: 600,
              fontSize: 13,
              cursor: 'pointer',
            }}
          >
            Depoimentos ({statements.length})
          </button>
        </div>

        {/* Content */}
        <div
          style={{
            padding: 22,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          {activeTab === 'clues' ? (
            collectedClues.length === 0 ? (
              <div
                style={{
                  padding: 24,
                  textAlign: 'center',
                  color: '#94a3b8',
                  fontSize: 14,
                  border: '1px dashed rgba(148, 163, 184, 0.25)',
                  borderRadius: 8,
                }}
              >
                Nenhuma pista coletada ainda. Entre na Casa da Vítima (Nº 42) e pressione{' '}
                <strong>E</strong> perto dos objetos para examiná-los.
              </div>
            ) : (
              collectedClues.map((clue) => {
                const meta = CATEGORY_META[clue.category];
                return (
                  <div
                    key={clue.id}
                    style={{
                      padding: 14,
                      borderRadius: 8,
                      background: 'rgba(30, 41, 59, 0.75)',
                      border: '1px solid rgba(148, 163, 184, 0.2)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                        marginBottom: 6,
                      }}
                    >
                      <strong style={{ fontSize: 15, color: '#f8fafc' }}>
                        {clue.title}
                      </strong>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: '3px 8px',
                          borderRadius: 999,
                          background: meta.bg,
                          color: meta.color,
                          flexShrink: 0,
                        }}
                      >
                        {meta.label}
                      </span>
                    </div>
                    <p
                      style={{
                        margin: 0,
                        fontSize: 13.5,
                        lineHeight: 1.5,
                        color: '#cbd5e1',
                      }}
                    >
                      {clue.description}
                    </p>
                    <div style={{ marginTop: 8, fontSize: 11.5, color: '#64748b' }}>
                      Local: {clue.locationName}
                    </div>
                  </div>
                );
              })
            )
          ) : (
            statements.map((stmt) => (
              <div
                key={stmt.id}
                style={{
                  padding: 14,
                  borderRadius: 8,
                  background: 'rgba(30, 41, 59, 0.75)',
                  border: '1px solid rgba(148, 163, 184, 0.2)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    gap: 8,
                    marginBottom: 6,
                  }}
                >
                  <strong style={{ fontSize: 15, color: '#f8fafc' }}>
                    {stmt.author}
                  </strong>
                  <span style={{ fontSize: 12, color: '#7dd3fc' }}>• {stmt.role}</span>
                </div>
                <p
                  style={{
                    margin: 0,
                    fontSize: 13.5,
                    lineHeight: 1.55,
                    color: '#cbd5e1',
                    fontStyle: 'italic',
                  }}
                >
                  “{stmt.text}”
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
