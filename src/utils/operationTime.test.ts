import { expect, test } from 'vitest'
import type { ActiveOperation } from '../types/operation'
import { formatDuration, operationTime } from './operationTime'

const active: ActiveOperation = {
  taskId: 'task-010', operatorId: 'op-01', status: 'running', startedAt: 1000, pauses: [],
}

test('таймер не зависит от числа обновлений, после нормы растёт только время', () => {
  expect(operationTime(null, 5000, 10000).workMs).toBe(0)
  expect(operationTime(active, 500, 10000).workMs).toBe(0)
  expect(operationTime(active, 6000, 10000).percent).toBe(50)
  expect(operationTime(active, 11000, 10000)).toMatchObject({ percent: 100, exceeded: false })
  expect(operationTime(active, 16000, 10000)).toEqual({
    workMs: 15000, pauseMs: 0, percent: 100, exceeded: true,
  })
  expect(formatDuration(0)).toBe('00:00')
  expect(formatDuration(3599999)).toBe('59:59')
  expect(formatDuration(3600000)).toBe('01:00:00')
})

test('рабочее время исключает закрытую и текущую паузы', () => {
  const paused: ActiveOperation = {
    ...active, status: 'paused', pauses: [
      { reasonId: 'a', startedAt: 2000, endedAt: 4000 },
      { reasonId: 'b', startedAt: 6000, endedAt: null },
    ],
  }
  expect(operationTime(paused, 9000, 10000)).toMatchObject({ workMs: 3000, pauseMs: 5000 })
  expect(operationTime(paused, 12000, 10000)).toMatchObject({ workMs: 3000, pauseMs: 8000 })
})
