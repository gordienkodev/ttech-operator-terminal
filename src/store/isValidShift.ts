import type { ShiftState } from '../types/operation'

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isCount(value: unknown) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

export function isValidShift(value: unknown): value is ShiftState {
  if (!isRecord(value) || !isText(value.id) || !isCount(value.createdAt)) return false
  const { tasks, activeOperation, results } = value
  if (!Array.isArray(tasks) || !isRecord(results)) return false

  const ids = new Set<string>()
  for (const task of tasks) {
    if (!isRecord(task) || !isText(task.id) || ids.has(task.id) ||
        !isText(task.name) || !isText(task.code) || !isCount(task.normMs) || !task.normMs) {
      return false
    }
    ids.add(task.id)
  }

  if (activeOperation !== null && (
    !isRecord(activeOperation) || !isText(activeOperation.taskId) ||
    !ids.has(activeOperation.taskId) || Object.hasOwn(results, activeOperation.taskId) ||
    (activeOperation.status !== 'running' && activeOperation.status !== 'paused')
  )) return false

  return Object.entries(results).every(([id, result]) =>
    ids.has(id) && isRecord(result) && result.taskId === id &&
    isCount(result.goodCount) && isCount(result.rejectCount),
  )
}
