import type { ReasonSelection } from '../types/operation'

export const pauseReasons = [
  { id: 'tool-change', label: 'Замена инструмента' },
  { id: 'setup', label: 'Наладка' },
  { id: 'no-blanks', label: 'Нет заготовок' },
  { id: 'quality-control', label: 'Ожидание ОТК' },
  { id: 'malfunction', label: 'Неисправность' },
  { id: 'break', label: 'Перерыв' },
  { id: 'other', label: 'Другая причина' },
]

export function normalizePauseReason(value: unknown): ReasonSelection | null {
  if (!value || typeof value !== 'object' || !('reasonId' in value)) return null
  const { reasonId } = value
  if (typeof reasonId !== 'string' || !pauseReasons.some(item => item.id === reasonId)) return null
  if (reasonId !== 'other') return { reasonId }
  const comment = 'comment' in value && typeof value.comment === 'string' && value.comment.trim()
  return comment ? { reasonId, comment } : null
}
