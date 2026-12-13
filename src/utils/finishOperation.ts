import { OVERTIME_THRESHOLD_RATIO } from '../config/constants'
import type { ActiveOperation, FinishSnapshot, ProductionCounts } from '../types/operation'
import { operationTime } from './operationTime'

export function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

export function requiresOvertimeReason({ workMs, normMs }: FinishSnapshot) {
  return workMs > normMs * (1 + OVERTIME_THRESHOLD_RATIO)
}

export function matchesPauses(expected: ActiveOperation['pauses'], saved: unknown) {
  return Array.isArray(saved) && saved.length === expected.length && expected.every((pause, index) => {
    const item = saved[index]
    return item?.startedAt === pause.startedAt && item.endedAt === pause.endedAt &&
      item.reasonId === pause.reasonId && item.comment === pause.comment
  })
}

export function matchesSnapshot(expected: FinishSnapshot, saved: Partial<Record<keyof FinishSnapshot, unknown>>) {
  return expected.taskId === saved.taskId && expected.operatorId === saved.operatorId &&
    expected.startedAt === saved.startedAt && expected.finishedAt === saved.finishedAt &&
    expected.normMs === saved.normMs && expected.workMs === saved.workMs && expected.pauseMs === saved.pauseMs &&
    expected.goodCount === saved.goodCount && expected.rejectCount === saved.rejectCount &&
    matchesPauses(expected.pauses, saved.pauses)
}

export function prepareFinish(
  active: ActiveOperation, normMs: number, counts: ProductionCounts, finishedAt = Date.now(),
): FinishSnapshot | null {
  const { taskId, operatorId, startedAt, pauses } = active
  const { goodCount, rejectCount } = counts
  const last = pauses.at(-1)
  if (!isCount(goodCount) || !isCount(rejectCount) || !isCount(normMs) || !normMs ||
      !isCount(finishedAt) || finishedAt > 8.64e15 ||
      finishedAt < (last?.endedAt ?? last?.startedAt ?? startedAt) ||
      (active.status === 'paused') !== (last?.endedAt === null)) return null

  const { workMs, pauseMs } = operationTime(active, finishedAt, normMs)
  return {
    taskId, operatorId, startedAt, finishedAt, normMs, workMs, pauseMs, goodCount, rejectCount,
    pauses: pauses.map(pause => ({ ...pause, endedAt: pause.endedAt ?? finishedAt })),
  }
}
