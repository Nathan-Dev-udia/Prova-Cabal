import type { ClueCategory } from '../game/caseTypes';

export const CLUE_CATEGORY_META: Record<
  ClueCategory,
  { label: string; bg: string; color: string }
> = {
  physical: {
    label: 'Prova Física',
    bg: 'rgba(234, 179, 8, 0.16)',
    color: '#fde047',
  },
  digital: {
    label: 'Digital',
    bg: 'rgba(56, 189, 248, 0.16)',
    color: '#7dd3fc',
  },
  document: {
    label: 'Documento',
    bg: 'rgba(251, 146, 60, 0.16)',
    color: '#fdba74',
  },
  observation: {
    label: 'Observação',
    bg: 'rgba(74, 222, 128, 0.16)',
    color: '#86efac',
  },
};
