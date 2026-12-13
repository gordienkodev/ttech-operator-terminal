import { expect, test, vi } from 'vitest'
import { createTerminalStore } from './useTerminalStore'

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
  store.setState({ shift: { ...shift, activeOperation: { taskId: shift.tasks[0].id, status: 'running' } } })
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
