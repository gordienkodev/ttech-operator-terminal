import type { ActiveOperation } from '../types/operation'

const minutes = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 })
const percent = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1, roundingMode: 'ceil' })

export function formatDeviation(workMs: number, normMs: number) {
  const difference = workMs - normMs
  if (!difference) return 'По норме'
  const sign = difference > 0 ? '+' : '−'
  const delta = Math.abs(difference)
  return `${sign}${minutes.format(delta / 60_000)} мин (${sign}${percent.format(delta / normMs * 100)}%)`
}

export function operationTime(active: ActiveOperation | null, now: number, normMs: number) {
  const elapsedMs = active ? Math.max(0, now - active.startedAt) : 0
  let pauseMs = 0
  for (const pause of active?.pauses ?? []) {
    pauseMs += Math.max(0, Math.min(now, pause.endedAt ?? now) - pause.startedAt)
  }
  const workMs = Math.max(0, elapsedMs - pauseMs)
  return {
    workMs,
    pauseMs,
    percent: Math.min(100, workMs / normMs * 100),
    exceeded: workMs > normMs,
  }
}

export function formatDuration(ms: number) {
  const seconds = Math.floor(ms / 1000)
  const hours = Math.floor(seconds / 3600)
  const parts = [Math.floor(seconds / 60) % 60, seconds % 60]
  if (hours) parts.unshift(hours)
  return parts.map(part => String(part).padStart(2, '0')).join(':')
}
