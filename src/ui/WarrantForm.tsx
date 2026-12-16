import { useState, type FormEvent } from 'react';
import type { WarrantConfig, WarrantField, WarrantOption } from '../game/caseTypes';
import {
  useGameStore,
  type WarrantEvaluation,
  type WarrantSubmission,
} from '../store/useGameStore';

function evaluateWarrant(sub: WarrantSubmission, config: WarrantConfig): WarrantEvaluation {
  const isCorrect = (field: WarrantField) => field.validOptionIds.includes(sub[field.id] ?? '');
  const sumPoints = (fields: WarrantField[]) => fields.reduce((sum, f) => sum + f.points, 0);

  const correct = config.fields.filter(isCorrect);
  return {
    approved: config.fields.filter((f) => f.mandatory).every(isCorrect),
    score: sumPoints(correct),
    maxScore: sumPoints(config.fields),
    bonusPoints: sumPoints(correct.filter((f) => !f.mandatory)),
    maxBonusPoints: sumPoints(config.fields.filter((f) => !f.mandatory)),
    correctCount: correct.length,
    wrongCount: config.fields.length - correct.length,
    totalFields: config.fields.length,
  };
}

interface SelectGroupProps {
  label: string;
  options: WarrantOption[];
  value: string;
  onChange: (value: string) => void;
}

function SelectGroup({ label, options, value, onChange }: SelectGroupProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <label
        style={{
          fontSize: 11.5,
          fontWeight: 700,
          color: '#3f3626',
          textTransform: 'uppercase',
          letterSpacing: '0.04em',
        }}
      >
        {label}
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{
          padding: '8px 10px',
          backgroundColor: '#f7f2e2',
          border: '2px solid #7c7358',
          color: '#1c1a13',
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
          fontSize: 12.5,
          fontWeight: 600,
          outline: 'none',
          cursor: 'pointer',
        }}
      >
        <option value="">
          {options.length > 0 ? '-- Selecionar --' : '-- Nenhuma prova coletada --'}
        </option>
        {options.map((opt) => (
          <option key={opt.id} value={opt.id}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function WarrantForm() {
  const activeModal = useGameStore((s) => s.activeModal);
  const caseTitle = useGameStore((s) => s.caseTitle);
  const warrantConfig = useGameStore((s) => s.warrantConfig);
  const warrantResult = useGameStore((s) => s.warrantResult);
  const setWarrantResult = useGameStore((s) => s.setWarrantResult);
  const closeModal = useGameStore((s) => s.closeModal);

  const collectedClues = useGameStore((s) => s.collectedClues);

  const [submission, setSubmission] = useState<WarrantSubmission>({});
  const [validationError, setValidationError] = useState<string | null>(null);

  if (activeModal?.type !== 'warrant' || !warrantConfig) return null;

  const collectedIds = new Set(collectedClues.map((c) => c.id));
  const mandatoryFields = warrantConfig.fields.filter((f) => f.mandatory);
  const bonusFields = warrantConfig.fields.filter((f) => !f.mandatory);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (mandatoryFields.some((f) => !submission[f.id])) {
      setValidationError(
        'Preencha todos os campos obrigatórios. Se faltar opção em algum deles, ainda há prova a coletar.'
      );
      return;
    }
    setValidationError(null);
    setWarrantResult(evaluateWarrant(submission, warrantConfig));
  };

  const renderField = (field: WarrantField) => (
    <SelectGroup
      key={field.id}
      label={`${warrantConfig.fields.indexOf(field) + 1}. ${field.label}`}
      options={field.options.filter((o) => !o.requiresClueId || collectedIds.has(o.requiresClueId))}
      value={submission[field.id] ?? ''}
      onChange={(value) => setSubmission((prev) => ({ ...prev, [field.id]: value }))}
    />
  );

  return (
    <div
      className="pp-screen-on"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 35,
        background: 'rgba(6, 8, 6, 0.25)',
        animationDelay: '0.95s',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 14,
        pointerEvents: 'auto',
      }}
      onClick={closeModal}
    >
      <div
        style={{
          width: '92vw',
          maxWidth: 940,
          maxHeight: '92vh',
          overflowY: 'auto',
          padding: 4,
          color: '#e6e2d3',
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '8px 10px',
            backgroundColor: '#262a23',
            border: '2px solid #3f443a',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                backgroundColor: '#151813',
                color: '#7dd3fc',
                padding: '3px 9px',
                fontSize: 11.5,
                fontWeight: 700,
                letterSpacing: '0.08em',
              }}
            >
              2ª DP • MESA DO INVESTIGADOR
            </span>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, textTransform: 'uppercase' }}>
              {activeModal.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={closeModal}
            className="pp-bevel-btn"
            style={{ padding: '6px 14px', fontSize: 12, fontWeight: 700 }}
          >
            LEVANTAR DA MESA [ESC]
          </button>
        </div>

        {/* O papel fica solto sobre a mesa 3D */}
        <div
          style={{
            padding: '4px 8px 10px 0',
          }}
        >
          {/* Official Judicial Cream Paper Sheet */}
          <div
            style={{
              backgroundColor: '#efe8d2',
              color: '#1c1a13',
              border: '3px solid #7c7358',
              boxShadow: '6px 8px 0 rgba(0, 0, 0, 0.5)',
              padding: '20px 24px',
              position: 'relative',
            }}
          >
            {/* Document Header */}
            <div
              style={{
                borderBottom: '3px double #5c5441',
                paddingBottom: 10,
                marginBottom: 16,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: 12,
              }}
            >
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#5c5441' }}>
                  PODER JUDICIÁRIO • PLANTÃO CRIMINAL
                </div>
                <h2 style={{ margin: '3px 0 0', fontSize: 18, fontWeight: 800 }}>
                  {warrantConfig.heading ?? 'PEDIDO DE MANDADO DE PRISÃO'}
                </h2>
                <div style={{ fontSize: 12, color: '#3f3626', marginTop: 4 }}>
                  Referência: {caseTitle}
                </div>
              </div>

              {warrantResult && (
                <div
                  style={{
                    border: `4px solid ${warrantResult.approved ? '#15803d' : '#b91c1c'}`,
                    color: warrantResult.approved ? '#15803d' : '#b91c1c',
                    padding: '6px 12px',
                    fontSize: 14,
                    fontWeight: 800,
                    letterSpacing: '0.08em',
                    transform: 'rotate(-3deg)',
                    backgroundColor: warrantResult.approved
                      ? 'rgba(22, 163, 74, 0.08)'
                      : 'rgba(185, 28, 28, 0.08)',
                    flexShrink: 0,
                  }}
                >
                  {warrantResult.approved
                    ? (warrantConfig.approvedStamp ?? '[ MANDADO APROVADO ]')
                    : (warrantConfig.deniedStamp ?? '[ MANDADO NEGADO ]')}
                </div>
              )}
            </div>

            {!warrantResult ? (
              <form
                onSubmit={handleSubmit}
                style={{ display: 'flex', flexDirection: 'column', gap: 18 }}
              >
                {/* Section I: Mandatory Pillars */}
                <div
                  style={{
                    border: '2px solid #8c8369',
                    backgroundColor: 'rgba(255, 255, 255, 0.25)',
                    padding: 14,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                  }}
                >
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 800,
                      color: '#7f1d1d',
                      borderBottom: '1px solid #b8af96',
                      paddingBottom: 5,
                    }}
                  >
                    {warrantConfig.mandatoryHeading ?? 'I. PILARES OBRIGATÓRIOS (NECESSÁRIOS PARA EMISSÃO DO MANDADO)'}
                  </div>

                  {mandatoryFields.map(renderField)}
                </div>

                {/* Section II: Bonus Evidence */}
                <div
                  style={{
                    border: '2px dashed #8c8369',
                    padding: 14,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                  }}
                >
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 800,
                      color: '#3f3626',
                      borderBottom: '1px solid #b8af96',
                      paddingBottom: 5,
                    }}
                  >
                    II. EVIDÊNCIAS COMPLEMENTARES (PONTOS EXTRAS DE CARREIRA)
                  </div>

                  {bonusFields.map(renderField)}
                </div>

                {validationError && (
                  <div
                    style={{
                      padding: '8px 12px',
                      backgroundColor: 'rgba(185, 28, 28, 0.12)',
                      border: '1px solid #b91c1c',
                      color: '#991b1b',
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                  >
                    {validationError}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                  <button
                    type="button"
                    onClick={closeModal}
                    className="pp-bevel-btn"
                    style={{ padding: '8px 16px', fontSize: 12, fontWeight: 700 }}
                  >
                    VOLTAR À INVESTIGAÇÃO
                  </button>
                  <button
                    type="submit"
                    className="pp-bevel-btn"
                    style={{
                      padding: '8px 18px',
                      fontSize: 12.5,
                      fontWeight: 700,
                      backgroundColor: '#1e462a',
                      color: '#bbf7d0',
                    }}
                  >
                    {warrantConfig.submitLabel ?? 'PROTOCOLAR PEDIDO AO JUIZ'}
                  </button>
                </div>
              </form>
            ) : (
              /* Judge Evaluation Verdict View */
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px 14px',
                    backgroundColor: '#e2d9be',
                    border: '2px solid #8c8369',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#5c5441' }}>
                      PARECER DO JUIZ PLANTONISTA
                    </div>
                    <div style={{ fontSize: 14, fontWeight: 800, marginTop: 2 }}>
                      {warrantResult.approved
                        ? (warrantConfig.approvedMessage ?? 'Mandado de prisão expedido conforme solicitado no relatório.')
                        : 'Pedido indeferido. A tese não fecha com as provas. Revise a linha do tempo.'}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 11, color: '#5c5441', fontWeight: 700 }}>
                      PONTUAÇÃO
                    </div>
                    <div style={{ fontSize: 22, fontWeight: 800, color: '#14120d' }}>
                      {warrantResult.score} / {warrantResult.maxScore}
                    </div>
                    <div style={{ fontSize: 10.5, color: '#3f3626' }}>
                      Bônus extras: +{warrantResult.bonusPoints}/{warrantResult.maxBonusPoints}
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    border: '1px solid #8c8369',
                    backgroundColor: '#f7f2e2',
                    padding: 14,
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 12,
                  }}
                >
                  <div
                    style={{
                      padding: '10px 12px',
                      backgroundColor: 'rgba(22, 163, 74, 0.08)',
                      border: '2px solid #15803d',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <span style={{ fontSize: 12.5, fontWeight: 700, color: '#166534' }}>
                      ✓ Informações corretas
                    </span>
                    <span style={{ fontSize: 16, fontWeight: 800, color: '#14532d' }}>
                      {warrantResult.correctCount} / {warrantResult.totalFields}
                    </span>
                  </div>

                  <div
                    style={{
                      padding: '10px 12px',
                      backgroundColor: 'rgba(185, 28, 28, 0.08)',
                      border: '2px solid #b91c1c',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <span style={{ fontSize: 12.5, fontWeight: 700, color: '#991b1b' }}>
                      ✕ Informações incorretas
                    </span>
                    <span style={{ fontSize: 16, fontWeight: 800, color: '#7f1d1d' }}>
                      {warrantResult.wrongCount} / {warrantResult.totalFields}
                    </span>
                  </div>
                </div>

                {warrantResult.approved && (
                  <div style={{ border: '2px solid #8c8369', padding: '12px 16px' }}>
                    <div style={{ fontSize: 12, fontWeight: 800, marginBottom: 6 }}>DESFECHO DO CASO</div>
                    {warrantConfig.epilogue.map((paragraph) => (
                      <p key={paragraph} style={{ margin: '0 0 9px', fontSize: 13, lineHeight: 1.55 }}>
                        {paragraph}
                      </p>
                    ))}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                  {!warrantResult.approved && (
                    <button
                      type="button"
                      onClick={() => setWarrantResult(null)}
                      className="pp-bevel-btn"
                      style={{
                        padding: '8px 16px',
                        fontSize: 12,
                        fontWeight: 700,
                        backgroundColor: '#5c5228',
                        color: '#fef08a',
                      }}
                    >
                      REVISAR E REENVIAR
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={closeModal}
                    className="pp-bevel-btn"
                    style={{
                      padding: '8px 18px',
                      fontSize: 12,
                      fontWeight: 700,
                      backgroundColor: warrantResult.approved ? '#1e462a' : '#3b4036',
                    }}
                  >
                    {warrantResult.approved
                      ? 'ENCERRAR RELATÓRIO [ESC]'
                      : 'FECHAR [ESC]'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
