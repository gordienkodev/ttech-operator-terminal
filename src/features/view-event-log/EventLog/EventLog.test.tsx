import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'
import { createTerminalStore } from '../../../store/useTerminalStore'
import { prepareFinish } from '../../../utils/finishOperation'
import { EventLog } from './EventLog'

test('журнал двух операторов восстанавливает паузу и результаты без дублирования отметок', () => {
  let saved: string | null = null
  const storage = {
    getItem: () => saved,
    setItem: (_key: string, value: string) => { saved = value },
    removeItem: vi.fn(), clear: vi.fn(), key: vi.fn(), length: 0,
  }
  const reload = () => createTerminalStore(() => storage)
  let store = reload()
  const { shift, selectOperator, startOperation, pauseOperation } = store.getState()
  const [first, second] = shift.tasks
  const at = shift.createdAt
  const render = (taskId?: string) => renderToStaticMarkup(
    <EventLog shift={store.getState().shift} taskId={taskId} />,
  )
  expect(render()).toContain('Отметки за смену (0)')
  expect(render(first.id)).toContain('Отметок пока нет')
  selectOperator('op-01')
  startOperation(first.id, at)
  pauseOperation({ reasonId: 'other', comment: 'Проверка детали' }, at + 1000)
  store = reload()
  expect(render(first.id)).toContain('Другая причина — Проверка детали')
  const state = store.getState()
  state.resumeOperation(at + 6000)
  const counts = { goodCount: 12, rejectCount: 1 }
  const snapshot = prepareFinish(store.getState().shift.activeOperation!, first.normMs, counts, at + 15000)!
  expect(state.finishOperation(snapshot)).toBe(true)
  expect(state.finishOperation(snapshot)).toBe(false)
  expect(render()).toContain('Отметки за смену (4)')

  state.selectOperator('op-02')
  state.startOperation(second.id, at + 16000)
  const overtime = prepareFinish(store.getState().shift.activeOperation!, second.normMs, counts, at + 16000 + second.normMs * 2)!
  const reason = { reasonId: 'material', comment: 'Проверка материала' }
  expect(state.finishOperation(overtime, reason)).toBe(true)
  store = reload()
  const before = structuredClone(store.getState().shift)
  const all = render()
  expect(all).toMatch(/<details[^>]*open=""/)
  expect(all).toContain('Отметки за смену (6)')
  expect(all.match(/<li /g)).toHaveLength(6)
  expect(all.match(/Закончил/g)).toHaveLength(2)
  expect(all).toMatch(/Петров А. В.*Иванов И. И./)
  const firstLog = render(first.id)
  expect(firstLog).toMatch(/Начал.*Пауза.*Продолжил.*Простой 00:05.*Закончил/)
  expect(firstLog).toContain('Годных 12 · Брак 1 · Рабочее время 00:10')
  expect(firstLog).toContain(new Date(snapshot.finishedAt).toISOString())
  expect(firstLog).toContain(first.name)
  expect(firstLog.match(/Иванов/g)).toHaveLength(4)
  expect(firstLog).not.toMatch(/Петров|Причина превышения/)
  const secondLog = render(second.id)
  expect(secondLog).toContain(second.name)
  expect(secondLog).toContain('Особенности материала — Проверка материала')
  expect(secondLog.match(/Петров/g)).toHaveLength(2)
  expect(secondLog).not.toMatch(/Иванов|Пауза/)
  expect(store.getState().shift).toEqual(before)
})
