import type { ShiftState } from '../types/operation'
import { findOperator } from '../data/operators'
import { normalizePauseReason } from '../data/reasons'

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

  if (activeOperation !== null && (!isRecord(activeOperation) ||
      !Array.isArray(activeOperation.pauses))) return false
  const started = new Set<string>()
  let activeStarted = false
  let pauseIndex = 0
  let pausedAt: number | null = null
  let lastTime = value.createdAt
  for (const [index, event] of events.entries()) {
    if (!isRecord(event) || event.id !== value.id + ':' + index || event.shiftId !== value.id ||
        !isText(event.taskId) || !ids.has(event.taskId) ||
        !isText(event.operatorId) || !findOperator(event.operatorId) ||
        !isCount(event.at) || event.at < lastTime || event.at > 8.64e15) return false
    lastTime = event.at
    if (event.type === 'started') {
      if (activeStarted || started.has(event.taskId)) return false
      started.add(event.taskId)
      if (Object.hasOwn(results, event.taskId)) continue
      if (activeOperation?.startedAt !== event.at) return false
      activeStarted = true
    }
    if (!activeStarted || activeOperation?.taskId !== event.taskId ||
        activeOperation.operatorId !== event.operatorId || !Array.isArray(activeOperation.pauses)) return false
    if (event.type === 'started') continue

    const pause = activeOperation.pauses[pauseIndex]
    if (!isRecord(pause)) return false
    if (event.type === 'paused') {
      const reason = normalizePauseReason(event.reason)
      if (pausedAt !== null || pause.startedAt !== event.at || !reason ||
          !isRecord(event.reason) || reason.comment !== event.reason.comment ||
          pause.reasonId !== reason.reasonId || pause.comment !== reason.comment) return false
      pausedAt = event.at
    } else if (event.type === 'resumed') {
      if (pausedAt === null || pause.endedAt !== event.at || event.pauseMs !== event.at - pausedAt) return false
      pausedAt = null
      pauseIndex++
    } else return false
  }

  if (activeOperation) {
    const pauses = activeOperation.pauses
    if (!activeStarted || !Array.isArray(pauses) ||
        activeOperation.status !== (pausedAt === null ? 'running' : 'paused') ||
        pauses.length !== pauseIndex + Number(pausedAt !== null) ||
        (pausedAt !== null && pauses[pauseIndex].endedAt !== null)) return false
  }

  return Object.entries(results).every(([id, result]) =>
    ids.has(id) && isRecord(result) && result.taskId === id &&
    isCount(result.goodCount) && isCount(result.rejectCount),
  )
}
