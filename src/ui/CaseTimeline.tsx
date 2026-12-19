import { useEffect, useState, type CSSProperties, type FormEvent } from 'react';
import type { CaseDay } from '../game/caseTypes';
import { useGameStore, type TimelineNote } from '../store/useGameStore';

/** Aceita "2217", "22:17", "22h17" ou "9:05". Retorna HH:MM, ou null se não for um horário. */
function parseTime(raw: string): string | null {
  const match = raw.trim().match(/^(\d{1,2})\s*[:hH]?\s*(\d{2})$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

const DAY_LABELS: Record<CaseDay, string> = { sex: 'SEX', sab: 'SÁB', dom: 'DOM', seg: 'SEG', ter: 'TER' };
const DAY_ORDER: Record<CaseDay, number> = { sex: 0, sab: 1, dom: 2, seg: 3, ter: 4 };
const NEXT_DAY: Record<CaseDay, CaseDay> = { sex: 'sab', sab: 'dom', dom: 'seg', seg: 'ter', ter: 'sex' };
const sortKey = (item: { day: CaseDay; time: string }) => `${DAY_ORDER[item.day]}${item.time}`;

/** Largura aproximada do texto de uma linha, para o campo crescer com o conteúdo. */
const CHARS_PER_LINE = 28;

const inputStyle: CSSProperties = {
  border: '1px solid #8c8369',
  backgroundColor: '#f7f2e2',
  color: '#1c1a13',
  fontFamily: 'monospace',
  fontSize: 12.5,
  padding: '4px 5px',
  outline: 'none',
  minWidth: 0,
};

function DayToggle({ day, onChange }: { day: CaseDay; onChange: (day: CaseDay) => void }) {
  return (
    <button
      type="button"
      title="Trocar o dia"
      onClick={() => onChange(NEXT_DAY[day])}
      className="pp-bevel-btn"
      style={{ padding: '3px 5px', fontSize: 10.5, fontWeight: 700, flexShrink: 0 }}
    >
      {DAY_LABELS[day]}
    </button>
  );
}

function TimelineRow({ note }: { note: TimelineNote }) {
  const updateTimelineNote = useGameStore((s) => s.updateTimelineNote);
  const removeTimelineNote = useGameStore((s) => s.removeTimelineNote);
  const [timeDraft, setTimeDraft] = useState(note.time);

  useEffect(() => setTimeDraft(note.time), [note.time]);

  // Só grava ao sair do campo: a lista reordena pelo horário e a linha mudaria de lugar ao digitar
  const commitTime = () => {
    const parsed = parseTime(timeDraft);
    if (parsed) updateTimelineNote(note.id, { time: parsed });
    setTimeDraft(parsed ?? note.time);
  };

  return (
    <div style={{ padding: '6px 0', borderBottom: '1px dashed #b8af96' }}>
      <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
        <DayToggle day={note.day} onChange={(day) => updateTimelineNote(note.id, { day })} />
        <input
          aria-label="Horário"
          title="Editar horário"
          value={timeDraft}
          maxLength={5}
          onChange={(e) => setTimeDraft(e.target.value)}
          onBlur={commitTime}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur();
          }}
          style={{ ...inputStyle, width: 52, fontWeight: 700, color: '#7f1d1d' }}
        />
        <textarea
          aria-label="Acontecimento"
          value={note.text}
          rows={Math.max(1, Math.ceil(note.text.length / CHARS_PER_LINE))}
          onChange={(e) => updateTimelineNote(note.id, { text: e.target.value })}
          style={{ ...inputStyle, flex: 1, resize: 'none', lineHeight: 1.35 }}
        />
        <button
          type="button"
          title="Remover da linha do tempo"
          onClick={() => removeTimelineNote(note.id)}
          className="pp-bevel-btn"
          style={{ padding: '3px 7px', fontSize: 11, fontWeight: 700, flexShrink: 0 }}
        >
          ×
        </button>
      </div>
      {note.source && (
        <div style={{ fontSize: 10.5, color: '#5c5441', marginTop: 3 }}>Fonte: {note.source}</div>
      )}
    </div>
  );
}

/**
 * Linha do Tempo do quadro. Os registros das provas entram com o horário da fonte;
 * corrigir, completar e interpretar é trabalho do jogador.
 */
export function CaseTimeline({ onClose }: { onClose: () => void }) {
  const activeCaseId = useGameStore((s) => s.activeCaseId);
  const timeline = useGameStore((s) => s.timeline);
  const timelineNotes = useGameStore((s) => s.timelineNotes);
  const addTimelineNote = useGameStore((s) => s.addTimelineNote);

  const [day, setDay] = useState<CaseDay>(activeCaseId === 'case_02' ? 'sab' : 'seg');
  useEffect(() => {
    setDay(activeCaseId === 'case_02' ? 'sab' : 'seg');
  }, [activeCaseId]);
  const [time, setTime] = useState('');
  const [text, setText] = useState('');
  const [hasTimeError, setHasTimeError] = useState(false);

  const notes = [...timelineNotes].sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
  const usedSources = new Set(timelineNotes.map((n) => n.sourceId));
  const pending = timeline.filter((ev) => !usedSources.has(ev.id));
  const sources = [...new Set(pending.map((ev) => ev.source))];

  const handleAdd = (event: FormEvent) => {
    event.preventDefault();
    const parsed = parseTime(time);
    setHasTimeError(!parsed);
    if (!parsed || !text.trim()) return;
    addTimelineNote({ day, time: parsed, text: text.trim(), source: '' });
    setTime('');
    setText('');
  };

  return (
    <div
      data-board-ui="true"
      style={{
        width: 400,
        flexShrink: 0,
        backgroundColor: '#262a23',
        borderLeft: '3px solid #3f443a',
        display: 'flex',
        flexDirection: 'column',
        minHeight: 0,
      }}
    >
      <div
        style={{
          padding: '8px 12px',
          backgroundColor: '#1a1d18',
          borderBottom: '2px solid #3f443a',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <span style={{ fontSize: 11.5, fontWeight: 700, color: '#d9b44a' }}>LINHA DO TEMPO</span>
        <button
          type="button"
          title="Fechar linha do tempo"
          onClick={onClose}
          className="pp-bevel-btn"
          style={{ padding: '2px 7px', fontSize: 11, fontWeight: 700 }}
        >
          ×
        </button>
      </div>

      <div
        style={{
          flex: '1 1 55%',
          minHeight: 0,
          overflowY: 'auto',
          backgroundColor: '#efe8d2',
          color: '#1c1a13',
          padding: '8px 12px',
        }}
      >
        <form onSubmit={handleAdd} style={{ display: 'flex', gap: 5, marginBottom: 6 }}>
          <DayToggle day={day} onChange={setDay} />
          <input
            aria-label="Novo horário"
            value={time}
            onChange={(e) => {
              setTime(e.target.value);
              setHasTimeError(false);
            }}
            placeholder="hh:mm"
            maxLength={5}
            style={{ ...inputStyle, width: 52, borderColor: hasTimeError ? '#b91c1c' : '#8c8369' }}
          />
          <input
            aria-label="Novo acontecimento"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="O que aconteceu?"
            style={{ ...inputStyle, flex: 1 }}
          />
          <button
            type="submit"
            title="Adicionar à linha do tempo"
            className="pp-bevel-btn"
            style={{ padding: '3px 9px', fontSize: 12, fontWeight: 700 }}
          >
            +
          </button>
        </form>
        {hasTimeError && (
          <div style={{ fontSize: 11, color: '#991b1b', fontWeight: 700 }}>Use um horário como 22:17.</div>
        )}
        {notes.length === 0 && (
          <div style={{ fontSize: 12, color: '#5c5441', padding: '8px 0', lineHeight: 1.5 }}>
            Escreva um acontecimento acima ou traga um registro da lista abaixo. Você pode editar o horário e o
            texto de cada linha.
          </div>
        )}
        {notes.map((note) => (
          <TimelineRow key={note.id} note={note} />
        ))}
      </div>

      <div
        style={{
          flex: '1 1 45%',
          minHeight: 0,
          overflowY: 'auto',
          padding: '8px 12px',
          borderTop: '3px solid #3f443a',
        }}
      >
        <div style={{ fontSize: 10.5, fontWeight: 700, color: '#7dd3fc', marginBottom: 6 }}>
          REGISTROS DAS PROVAS ({pending.length})
        </div>
        {pending.length === 0 && (
          <div style={{ fontSize: 11, color: '#9ca3af' }}>Nenhum registro novo com horário.</div>
        )}
        {sources.map((source) => (
          <div key={source} style={{ marginBottom: 8 }}>
            <div style={{ fontSize: 10.5, color: '#d9b44a', marginBottom: 3 }}>{source}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {pending
                .filter((ev) => ev.source === source)
                .map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    title="Levar para a linha do tempo"
                    onClick={() =>
                      addTimelineNote({
                        sourceId: ev.id,
                        day: ev.day,
                        time: ev.time,
                        text: ev.description,
                        source: ev.source,
                      })
                    }
                    className="pp-bevel-btn"
                    style={{ textAlign: 'left', padding: '5px 8px', fontSize: 11 }}
                  >
                    + {DAY_LABELS[ev.day]} {ev.time} · {ev.description}
                  </button>
                ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
