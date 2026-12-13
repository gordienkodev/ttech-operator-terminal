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

export const overtimeReasons = [
  { id: 'complexity', label: 'Сложность детали' },
  { id: 'extra-processing', label: 'Дополнительная обработка' },
  { id: 'tool-issues', label: 'Проблемы с инструментом' },
  { id: 'extra-setup', label: 'Дополнительная наладка' },
  { id: 'material', label: 'Особенности материала' },
  { id: 'incorrect-norm', label: 'Предполагаемая некорректная норма' },
  { id: 'other', label: 'Другая причина' },
]

export function normalizeOvertimeReason(value: unknown): ReasonSelection | null {
  if (!value || typeof value !== 'object' || !('reasonId' in value)) return null
  const { reasonId } = value
  if (typeof reasonId !== 'string' || !overtimeReasons.some(item => item.id === reasonId)) return null
  const comment = 'comment' in value ? value.comment : undefined
  if (comment !== undefined && typeof comment !== 'string') return null
  const text = comment?.trim()
  if (text) return { reasonId, comment: text }
  return reasonId === 'other' ? null : { reasonId }
}
