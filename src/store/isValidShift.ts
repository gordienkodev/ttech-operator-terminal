import type { ShiftState } from '../types/operation'
import { findOperator } from '../data/operators'

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

export function isValidShift(value: unknown): value is ShiftState {
  if (!isRecord(value) || !isText(value.id) || !isCount(value.createdAt)) return false
  const { tasks, activeOperation, results, events } = value
  if (!Array.isArray(tasks) || !isRecord(results) || !Array.isArray(events)) return false

  const ids = new Set<string>()
  for (const task of tasks) {
    if (!isRecord(task) || !isText(task.id) || ids.has(task.id) ||
        !isText(task.name) || !isText(task.code) || !isCount(task.normMs) || !task.normMs) {
      return false
    }
    ids.add(task.id)
  }

  const started = new Set<string>()
  let lastTime = value.createdAt
  for (const [index, event] of events.entries()) {
    if (!isRecord(event) || event.id !== value.id + ':' + index || event.shiftId !== value.id ||
        event.type !== 'started' || !isText(event.taskId) || !ids.has(event.taskId) ||
        started.has(event.taskId) || !isText(event.operatorId) || !findOperator(event.operatorId) ||
        !isCount(event.at) || event.at < lastTime || event.at > 8.64e15 ||
        (!Object.hasOwn(results, event.taskId) && index !== events.length - 1)) return false
    started.add(event.taskId)
    lastTime = event.at
  }

  const last = events.at(-1)
  if (activeOperation === null) {
    if (last && !Object.hasOwn(results, last.taskId)) return false
  } else if (!isRecord(activeOperation) || !last || activeOperation.taskId !== last.taskId ||
      Object.hasOwn(results, last.taskId) || activeOperation.operatorId !== last.operatorId ||
      activeOperation.startedAt !== last.at || activeOperation.status !== 'running' ||
      !Array.isArray(activeOperation.pauses) || activeOperation.pauses.length !== 0) return false

  return Object.entries(results).every(([id, result]) =>
    ids.has(id) && isRecord(result) && result.taskId === id &&
    isCount(result.goodCount) && isCount(result.rejectCount),
  )
}
