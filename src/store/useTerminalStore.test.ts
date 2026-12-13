import { expect, test, vi } from 'vitest'
import { createTerminalStore } from './useTerminalStore'
import { getOperationStatus, selectOperations } from './selectors'
import { prepareFinish } from '../utils/finishOperation'
import { operationTime } from '../utils/operationTime'

function setup(initial: string | null = null) {
  const storage = {
    getItem: () => initial,
    setItem: vi.fn((_key: string, value: string) => {
      initial = value
    }),
    removeItem: vi.fn(),
    clear: vi.fn(),
    key: vi.fn(),
    length: 0,
  }
  const reload = () => createTerminalStore(() => storage)
  return { store: reload(), reload, storage }
}

function runningTask(normMs?: number) {
  const context = setup()
  const { store } = context
  const { shift, selectOperator, startOperation } = store.getState()
  const task = shift.tasks[0]
  if (normMs !== undefined) task.normMs = normMs
  selectOperator('op-01')
  startOperation(task.id, shift.createdAt)
  const prepare = (elapsed: number, goodCount = 0, rejectCount = 0) => prepareFinish(
    store.getState().shift.activeOperation!, task.normMs, { goodCount, rejectCount }, shift.createdAt + elapsed,
  )
  return { ...context, task, at: shift.createdAt, prepare }
}

test('завершение сохраняется одной записью, обновляет прогресс и исключает повторный запуск', () => {
  const { store, task, at, prepare, reload, storage } = runningTask()
  const { finishOperation, shift } = store.getState()
  const snapshot = prepare(15000, 12, 1)!
  expect(store.getState().shift).toBe(shift)
  storage.setItem.mockClear()
  expect(finishOperation(snapshot)).toBe(true)
  expect(finishOperation(snapshot)).toBe(false)
  expect(storage.setItem).toHaveBeenCalledTimes(1)
  const restored = reload().getState()
  expect(restored.shift.activeOperation).toBeNull()
  expect(restored.shift.results[task.id]).toMatchObject({
    goodCount: 12, rejectCount: 1, startedAt: at, finishedAt: at + 15000,
    operatorId: 'op-01', workMs: 15000, pauseMs: 0, normMs: task.normMs,
  })
  expect(restored.shift.events).toMatchObject([
    { type: 'started' }, { type: 'finished', taskId: task.id, at: at + 15000 },
  ])
  expect(selectOperations(restored.shift)).toMatchObject({
    progress: { total: 12, completed: 1, remaining: 11 }, completed: [task],
  })
  expect(restored.startOperation(task.id, at + 16000)).toBe(false)
  expect(restored.pauseOperation({ reasonId: 'break' }, at + 16000)).toBe(false)
  expect(restored.finishOperation({ ...snapshot, goodCount: 99 })).toBe(false)
  expect(reload().getState().shift).toEqual(restored.shift)
  expect(storage.setItem).toHaveBeenCalledTimes(1)
  expect(restored.startOperation(shift.tasks[1].id, at + 16000)).toBe(true)
  expect(reload().getState().shift.activeOperation?.taskId).toBe(shift.tasks[1].id)
})

test('завершение с 0/0 закрывает паузу в момент подтверждения без возобновления', () => {
  const { store, task, at, prepare, reload } = runningTask()
  const { pauseOperation, resumeOperation, finishOperation } = store.getState()
  pauseOperation({ reasonId: 'setup' }, at + 1000)
  resumeOperation(at + 3000)
  pauseOperation({ reasonId: 'break' }, at + 4000)
  expect(prepare(3999)).toBeNull()
  const snapshot = prepare(9000)!
  expect(store.getState().shift.activeOperation?.pauses.at(-1)?.endedAt).toBeNull()
  expect(finishOperation(snapshot)).toBe(true)
  const { shift } = reload().getState()
  expect(shift.events.map(event => event.type)).toEqual(['started', 'paused', 'resumed', 'paused', 'finished'])
  expect(shift.results[task.id]).toMatchObject({
    goodCount: 0, rejectCount: 0, workMs: 2000, pauseMs: 7000, finishedAt: at + 9000,
    pauses: [{ endedAt: at + 3000 }, { endedAt: at + 9000 }],
  })
})

test('сверх 120% рабочего времени завершение блокируется, ровно 120% допустимо', () => {
  const { store, task, at, prepare } = runningTask()
  const { finishOperation, pauseOperation } = store.getState()
  const limit = task.normMs * 1.2
  const before = store.getState().shift
  expect(finishOperation(prepare(limit + 1)!)).toBe(false)
  expect(store.getState().shift).toBe(before)
  pauseOperation({ reasonId: 'break' }, at + limit)
  expect(finishOperation(prepare(limit + 60000)!)).toBe(true)
})

test('невалидные количества и устаревшие данные не сохраняются', () => {
  const { store, prepare, at } = runningTask()
  const { finishOperation, pauseOperation } = store.getState()
  const snapshot = prepare(2000)!
  for (const invalid of [-1, 0.1, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    expect(prepare(2000, invalid)).toBeNull()
    expect(prepare(2000, 0, invalid)).toBeNull()
    expect(finishOperation({ ...snapshot, goodCount: invalid })).toBe(false)
  }
  expect(prepare(2000, Number.MAX_SAFE_INTEGER)).not.toBeNull()
  pauseOperation({ reasonId: 'break' }, at + 1000)
  expect(finishOperation(snapshot)).toBe(false)
  expect(store.getState().shift.activeOperation?.status).toBe('paused')
})

test('расхождение результата и журнала блокирует восстановление', () => {
  const { store, prepare, storage, task } = runningTask()
  store.getState().finishOperation(prepare(1000)!)
  const saved = JSON.parse(storage.getItem()!)
  saved.state.shift.results[task.id].workMs++
  expect(setup(JSON.stringify(saved)).store.getState().selectedOperatorId).toBeNull()
})

test('некорректные причины и переходы не меняют смену', () => {
  const { store, storage } = setup()
  const { shift, selectOperator, startOperation, pauseOperation, resumeOperation } = store.getState()
  const at = shift.createdAt
  selectOperator('op-01')
  expect(pauseOperation({ reasonId: 'break' }, at)).toBe(false)
  expect(resumeOperation(at)).toBe(false)
  startOperation(shift.tasks[0].id, at + 1)
  const running = store.getState().shift
  expect(pauseOperation({ reasonId: 'setup' }, at)).toBe(false)
  expect(resumeOperation(at + 2)).toBe(false)
  for (const reason of [
    { reasonId: '' }, { reasonId: 'unknown' }, { reasonId: 'other' },
    { reasonId: 'other', comment: '  \n ' },
  ]) expect(pauseOperation(reason, at + 2)).toBe(false)
  expect(store.getState().shift).toBe(running)
  expect(storage.setItem).toHaveBeenCalledTimes(2)
})

test('две паузы с перезагрузкой исключаются из работы и записываются один раз', () => {
  const { store, reload, storage } = setup()
  const { shift, selectOperator, startOperation, pauseOperation } = store.getState()
  const at = shift.createdAt
  selectOperator('op-01')
  startOperation(shift.tasks[0].id, at)
  expect(pauseOperation({ reasonId: 'other', comment: '  Проверка  ' }, at + 2000)).toBe(true)
  expect(pauseOperation({ reasonId: 'break' }, at + 2000)).toBe(false)
  const restored = reload()
  const paused = restored.getState()
  expect(paused.shift.activeOperation).toMatchObject({
    status: 'paused',
    pauses: [{ reasonId: 'other', comment: 'Проверка', startedAt: at + 2000, endedAt: null }],
  })
  expect(operationTime(paused.shift.activeOperation, at + 5000, 10000))
    .toMatchObject({ workMs: 2000, pauseMs: 3000 })
  expect(paused.resumeOperation(at + 1999)).toBe(false)
  expect(paused.resumeOperation(at + 5000)).toBe(true)
  expect(paused.resumeOperation(at + 5000)).toBe(false)
  expect(paused.pauseOperation({ reasonId: 'setup', comment: 'скрытый текст' }, at + 6000)).toBe(true)
  expect(paused.resumeOperation(at + 8000)).toBe(true)
  const final = reload().getState().shift
  expect(final.activeOperation?.status).toBe('running')
  expect(operationTime(final.activeOperation, at + 9000, 10000))
    .toMatchObject({ workMs: 4000, pauseMs: 5000 })
  expect(final.events).toMatchObject([
    { type: 'started' },
    { type: 'paused', reason: { reasonId: 'other', comment: 'Проверка' } },
    { type: 'resumed', pauseMs: 3000 },
    { type: 'paused', reason: { reasonId: 'setup' } },
    { type: 'resumed', pauseMs: 2000 },
  ])
  expect(final.activeOperation?.pauses[1].comment).toBeUndefined()
  expect(storage.setItem).toHaveBeenCalledTimes(6)
})

test('расхождение причины паузы и журнала блокирует восстановление', () => {
  const { store, reload } = setup()
  const { shift, selectOperator, startOperation, pauseOperation } = store.getState()
  selectOperator('op-01')
  startOperation(shift.tasks[0].id, shift.createdAt)
  pauseOperation({ reasonId: 'break' }, shift.createdAt)
  const saved = structuredClone(store.getState().shift)
  saved.activeOperation!.pauses[0].reasonId = 'setup'
  store.setState({ shift: saved })
  expect(reload().getState().storageWarning).toBeTruthy()
})

test('выбор и смена сохраняют только ID, последняя запись восстанавливается', () => {
  const { store, reload, storage } = setup()
  expect(store.getState().selectedOperatorId).toBeNull()
  expect(store.getState().storageWarning).toBeNull()
  expect(store.getState().selectOperator('op-01')).toBe(true)
  expect(storage.setItem).toHaveBeenCalledWith(
    'ttech-operator-terminal',
    JSON.stringify({ state: { selectedOperatorId: 'op-01', shift: store.getState().shift }, version: 1 }),
  )
  const restored = reload()
  expect(restored.getState().selectedOperatorId).toBe('op-01')
  expect(restored.getState().selectOperator('op-02')).toBe(true)
  expect(reload().getState().selectedOperatorId).toBe('op-02')
})

test('запись этапа 2 сохраняет оператора и получает демосмену', () => {
  const { store } = setup('{"version":1,"state":{"selectedOperatorId":"op-01"}}')
  expect(store.getState().selectedOperatorId).toBe('op-01')
  expect(store.getState().shift.tasks).toHaveLength(12)
})

test('смена оператора и перезагрузка сохраняют назначения и результаты', () => {
  const { store, reload } = setup()
  store.getState().selectOperator('op-01')
  const shift = store.getState().shift
  const task = { ...shift.tasks[0], normMs: 42_000 }
  const results = { [task.id]: { taskId: task.id, goodCount: 2, rejectCount: 0 } }
  store.setState({ shift: { ...shift, tasks: [task], results } })
  store.getState().selectOperator('op-02')
  expect(reload().getState().shift).toEqual({ ...shift, tasks: [task], results })
})

test('запуск атомарно сохраняет одно событие, запрещает повторный и параллельный старт', () => {
  const { store, reload, storage } = setup()
  const { startOperation, selectOperator, shift } = store.getState()
  const [first, second] = shift.tasks
  const now = shift.createdAt + 500
  expect(startOperation(first.id, now)).toBe(false)
  selectOperator('op-01')
  expect(startOperation('missing', now)).toBe(false)
  expect(startOperation(first.id, shift.createdAt - 1)).toBe(false)
  expect(startOperation(first.id, now)).toBe(true)
  expect(startOperation(first.id, now)).toBe(false)
  expect(startOperation(second.id, now + 1)).toBe(false)
  expect(storage.setItem).toHaveBeenCalledTimes(2)
  const restored = reload().getState()
  expect(restored.selectedOperatorId).toBe('op-01')
  expect(getOperationStatus(restored.shift, first.id)).toBe('running')
  expect(restored.shift.activeOperation).toEqual({
    taskId: first.id, operatorId: 'op-01', startedAt: now, status: 'running', pauses: [],
  })
  expect(restored.shift.events).toEqual([{
    id: expect.any(String), type: 'started', shiftId: shift.id, taskId: first.id, operatorId: 'op-01', at: now,
  }])
  expect(restored.selectOperator('op-02')).toBe(false)
  expect(restored.startOperation(second.id, now + 1000)).toBe(false)
})

test('смена этапа 3 получает пустой журнал, завершённое задание нельзя запустить', () => {
  const { shift } = setup().store.getState()
  const taskId = shift.tasks[0].id
  shift.results[taskId] = { taskId, goodCount: 1, rejectCount: 0 }
  const { store } = setup(JSON.stringify({
    version: 1, state: { selectedOperatorId: 'op-01', shift: { ...shift, events: undefined } },
  }))
  expect(store.getState().selectedOperatorId).toBe('op-01')
  expect(store.getState().startOperation(taskId, shift.createdAt)).toBe(false)
  expect(store.getState().shift.events).toEqual([])
})

test('несовпадение оператора или события с активным заданием блокирует восстановление', () => {
  const { store, reload } = setup()
  store.getState().selectOperator('op-01')
  store.getState().startOperation('task-010')
  store.setState({ selectedOperatorId: 'op-02' })
  expect(reload().getState().storageWarning).toBeTruthy()
  store.setState({ selectedOperatorId: 'op-01', shift: { ...store.getState().shift, events: [] } })
  expect(reload().getState().storageWarning).toBeTruthy()
})

test('неизвестный ID не меняет текущий выбор', () => {
  const { store, storage } = setup()
  store.getState().selectOperator('op-01')
  expect(store.getState().selectOperator('unknown')).toBe(false)
  expect(store.getState().selectedOperatorId).toBe('op-01')
  expect(storage.setItem).toHaveBeenCalledTimes(1)
})

test('активная операция блокирует смену оператора', () => {
  const { store } = setup()
  store.getState().selectOperator('op-01')
  const { shift } = store.getState()
  expect(store.getState().startOperation(shift.tasks[0].id, shift.createdAt)).toBe(true)
  expect(store.getState().selectOperator('op-02')).toBe(false)
  expect(store.getState().selectedOperatorId).toBe('op-01')
})

test.each([
  '{',
  '{"version":1,"state":null}',
  '{"version":1,"state":{"selectedOperatorId":"op-01","shift":{"tasks":null}}}',
  '{"version":1,"state":{"selectedOperatorId":"unknown"}}',
  '{"version":2,"state":{"selectedOperatorId":"op-01"}}',
])('ошибочная запись требует нового выбора без перезаписи при загрузке (%s)', (raw) => {
  const { store, storage } = setup(raw)
  expect(store.getState().selectedOperatorId).toBeNull()
  expect(store.getState().storageWarning).toBeTruthy()
  expect(storage.setItem).not.toHaveBeenCalled()
  store.getState().selectOperator('op-03')
  expect(store.getState().storageWarning).toBeNull()
})

test('ошибка записи оставляет выбор в памяти и показывает предупреждение', () => {
  const { store, storage } = setup()
  storage.setItem.mockImplementation(() => { throw new Error('QuotaExceededError') })
  expect(store.getState().selectOperator('op-01')).toBe(true)
  expect(store.getState().selectedOperatorId).toBe('op-01')
  expect(store.getState().storageWarning).toContain('не сохранён')
})

test.each([29_999, 30_000, 35_999, 36_000])('норма 30 с, работа %i мс — причина не нужна', elapsed => {
  const { store, prepare } = runningTask(30_000)
  expect(store.getState().finishOperation(prepare(elapsed)!)).toBe(true)
})

test('при превышении без причины нет частичного сохранения, повторная попытка фиксирует новое время', () => {
  const { store, prepare, reload, task, at, storage } = runningTask(30_000)
  const { finishOperation, shift } = store.getState()
  storage.setItem.mockClear()
  const draft = prepare(36_001, 12, 1)!
  expect(finishOperation(draft)).toBe(false)
  expect(finishOperation(draft, { reasonId: 'break' })).toBe(false)
  expect(finishOperation(draft, { reasonId: 'other' })).toBe(false)
  expect(finishOperation(draft, { reasonId: 'other', comment: '   ' })).toBe(false)
  expect(storage.setItem).not.toHaveBeenCalled()
  expect(reload().getState().shift).toEqual(shift)

  const snapshot = prepare(39_000, 13, 1)!
  const reason = { reasonId: 'material' }
  const clock = vi.spyOn(Date, 'now').mockReturnValue(at + 55_000)
  try {
    expect(finishOperation(snapshot, reason)).toBe(true)
    expect(finishOperation(snapshot, reason)).toBe(false)
  } finally {
    clock.mockRestore()
  }
  expect(storage.setItem).toHaveBeenCalledTimes(1)
  const restored = reload().getState().shift
  expect(restored.activeOperation).toBeNull()
  expect(restored.events).toMatchObject([{ type: 'started' }, { type: 'finished', at: at + 39_000, taskId: task.id }])
  expect(restored.results[task.id]).toEqual({ ...snapshot, overtimeReason: reason })
  expect(selectOperations(restored).completed).toContainEqual(task)
})

test.each(['other', 'complexity'])('причина %s с комментарием сохраняется при завершении на паузе', reasonId => {
  const { store, prepare, reload, task, at } = runningTask(30_000)
  const { finishOperation, pauseOperation } = store.getState()
  pauseOperation({ reasonId: 'break' }, at + 37_000)
  const draft = prepare(60_000)!
  expect(finishOperation(draft, { reasonId, comment: '  Проверка  ' })).toBe(true)
  const { shift } = reload().getState()
  expect(shift.results[task.id]).toMatchObject({
    workMs: 37_000, pauseMs: 23_000, overtimeReason: { reasonId, comment: 'Проверка' },
  })
  expect(shift.events.map(event => event.type)).toEqual(['started', 'paused', 'finished'])
  store.setState({ shift: { ...shift, results: { [task.id]: draft } } })
  expect(reload().getState().storageWarning).toBeTruthy()
})
