import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { createDemoShift } from '../data/demoOperations'
import { OperationList } from '../features/view-operations/OperationList/OperationList'
import { getOperationStatus, selectEvents, selectOperations } from './selectors'

test('журнал фильтрует смену и задание, сохраняя порядок записи при равном времени', () => {
  const shift = createDemoShift()
  const [first, second] = shift.tasks
  const common = { shiftId: shift.id, taskId: first.id, operatorId: 'op-01', at: 20 }
  shift.events = [
    { ...common, id: 'a', type: 'paused', reason: { reasonId: 'break' } },
    { ...common, id: 'b', type: 'resumed', pauseMs: 0 },
    { ...common, id: 'c', type: 'started', at: 10 },
    { ...common, id: 'd', type: 'started', taskId: second.id, at: 30 },
    { ...common, id: 'e', type: 'started', shiftId: 'another' },
  ]
  const ids = (id?: string) => selectEvents(shift, id).map(event => event.id)
  expect(ids()).toEqual(['d', 'a', 'b', 'c'])
  expect(ids(first.id)).toEqual(['c', 'a', 'b'])
  expect(ids(second.id)).toEqual(['d'])
  expect(shift.events.map(event => event.id)).toEqual(['a', 'b', 'c', 'd', 'e'])
})

test('демосмена начинается с 12 уникальных заданий без результатов', () => {
  const shift = createDemoShift()
  expect(new Set(shift.tasks.map(task => task.id)).size).toBe(12)
  expect(shift.tasks.every(task => task.normMs > 0 && getOperationStatus(shift, task.id) === 'pending')).toBe(true)
  expect(selectOperations(shift).progress).toEqual({ total: 12, remaining: 12, completed: 0, percent: 0 })
})

test.each(['running', 'paused'] as const)('%s остаётся в списке, результаты учитываются только для назначенных заданий', status => {
  const shift = createDemoShift()
  shift.tasks = shift.tasks.slice(0, 4)
  const [first, second, third, fourth] = shift.tasks
  shift.activeOperation = { taskId: second.id, status, operatorId: 'op-01', startedAt: shift.createdAt, pauses: [] }
  for (const taskId of [first.id, 'other']) {
    shift.results[taskId] = { taskId, goodCount: 8, rejectCount: 1 }
  }
  expect(getOperationStatus(shift, second.id)).toBe(status)
  const { todo, completed, progress } = selectOperations(shift)
  expect(todo).toEqual([second, third, fourth])
  expect(completed).toEqual([first])
  expect(progress).toEqual({ total: 4, completed: 1, remaining: 3, percent: 25 })
  const html = renderToStaticMarkup(
    <OperationList tasks={completed} results={shift.results} emptyMessage="" onOpen={() => {}} />,
  )
  expect(html).toContain(first.name)
  expect(html).toContain('Годных 8 · Брак 1')
  expect(html).not.toContain(second.name)
})

test('пустая смена даёт нулевой прогресс', () => {
  expect(selectOperations({ ...createDemoShift(), tasks: [] })).toEqual({
    todo: [], completed: [], progress: { total: 0, completed: 0, remaining: 0, percent: 0 },
  })
})

test('все задания завершены', () => {
  const shift = createDemoShift()
  for (const { id } of shift.tasks) {
    shift.results[id] = { taskId: id, goodCount: 0, rejectCount: 0 }
  }
  expect(selectOperations(shift).progress).toEqual({ total: 12, completed: 12, remaining: 0, percent: 100 })
})
