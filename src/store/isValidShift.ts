import type { ActiveOperation, ShiftState } from '../types/operation'
import { findOperator } from '../data/operators'
import { normalizeOvertimeReason, normalizePauseReason } from '../data/reasons'
import { isCount, matchesPauses, matchesSnapshot, prepareFinish, requiresOvertimeReason } from '../utils/finishOperation'

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

export function isValidShift(value: unknown): value is ShiftState {
  if (!isRecord(value) || !isText(value.id) || !isCount(value.createdAt)) return false
  const { tasks, activeOperation, results, events } = value
  if (!Array.isArray(tasks) || !isRecord(results) || !Array.isArray(events)) return false

  const norms = new Map<string, number>()
  for (const task of tasks) {
    if (!isRecord(task) || !isText(task.id) || norms.has(task.id) ||
        !isText(task.name) || !isText(task.code) || !isCount(task.normMs) || !task.normMs) {
      return false
    }
    norms.set(task.id, task.normMs)
  }

  // Воспроизводим журнал, сверяя каждый результат и оставшуюся активную операцию.
  const finished = new Set<string>()
  let active: ActiveOperation | null = null
  let lastTime = value.createdAt
  for (const [index, event] of events.entries()) {
    if (!isRecord(event) || event.id !== value.id + ':' + index || event.shiftId !== value.id ||
        !isText(event.taskId) || !norms.has(event.taskId) ||
        !isText(event.operatorId) || !findOperator(event.operatorId) ||
        !isCount(event.at) || event.at < lastTime || event.at > 8.64e15) return false
    const { taskId, operatorId, at } = event
    lastTime = at
    if (event.type === 'started') {
      if (active || finished.has(taskId)) return false
      active = { taskId, operatorId, startedAt: at, status: 'running', pauses: [] }
      continue
    }
    if (!active || active.taskId !== taskId || active.operatorId !== operatorId) return false
    if (event.type === 'paused') {
      const reason = normalizePauseReason(event.reason)
      if (active.status !== 'running' || !reason ||
          !isRecord(event.reason) || reason.comment !== event.reason.comment) return false
      active.pauses.push({ ...reason, startedAt: at, endedAt: null })
      active.status = 'paused'
    } else if (event.type === 'resumed') {
      const pause = active.pauses.at(-1)
      if (pause?.endedAt !== null || event.pauseMs !== at - pause.startedAt) return false
      pause.endedAt = at
      active.status = 'running'
    } else if (event.type === 'finished') {
      const result = results[taskId]
      if (!isRecord(result) || !isCount(result.goodCount) || !isCount(result.rejectCount)) return false
      const snapshot = prepareFinish(active, norms.get(taskId)!, {
        goodCount: result.goodCount, rejectCount: result.rejectCount,
      }, at)
      if (!snapshot || !matchesSnapshot(snapshot, result)) return false
      if (requiresOvertimeReason(snapshot)) {
        const reason = normalizeOvertimeReason(result.overtimeReason)
        if (!reason || !isRecord(result.overtimeReason) || reason.comment !== result.overtimeReason.comment) return false
      } else if (result.overtimeReason !== undefined) return false
      finished.add(taskId)
      active = null
    } else return false
  }

  for (const [id, result] of Object.entries(results)) {
    if (finished.has(id)) continue
    if (!norms.has(id) || active?.taskId === id || !isRecord(result) || result.taskId !== id ||
        Object.keys(result).length !== 3 || !isCount(result.goodCount) || !isCount(result.rejectCount)) return false
  }

  if (!active) return activeOperation === null
  return isRecord(activeOperation) && active.taskId === activeOperation.taskId &&
    active.operatorId === activeOperation.operatorId && active.startedAt === activeOperation.startedAt &&
    active.status === activeOperation.status && matchesPauses(active.pauses, activeOperation.pauses)
}
