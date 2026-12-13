import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'
import { createDemoShift } from '../../data/demoOperations'
import { OvertimeReasonModal } from '../../features/explain-overtime/OvertimeReasonModal/OvertimeReasonModal'
import { FinishOperationModal } from '../../features/finish-operation/FinishOperationModal/FinishOperationModal'
import { PauseReasonModal } from '../../features/pause-operation/PauseReasonModal/PauseReasonModal'
import { OperationPage } from './OperationPage'
import { OperationsPage } from '../OperationsPage/OperationsPage'
import * as terminal from '../../store/useTerminalStore'

test('окно завершения открывается с двумя нулевыми счётчиками и доступной отменой', () => {
  const confirm = vi.fn()
  const html = renderToStaticMarkup(
    <FinishOperationModal task={createDemoShift().tasks[0]} onConfirm={confirm} onDismiss={() => {}} />,
  )
  expect(html).toContain('Годные')
  expect(html).toContain('Брак')
  expect(html.match(/>0<\/output>/g)).toHaveLength(2)
  expect(html.match(/disabled="">−1/g)).toHaveLength(2)
  expect(html.match(/>\+10<\/button>/g)).toHaveLength(2)
  expect(html).toContain('Отмена')
  expect(confirm).not.toHaveBeenCalled()
})

test('выбор причины не запускает паузу, доступна отмена и заблокировано подтверждение', () => {
  const confirm = vi.fn()
  const html = renderToStaticMarkup(<PauseReasonModal onConfirm={confirm} onDismiss={() => {}} />)
  expect(html.match(/type="radio"/g)).toHaveLength(7)
  expect(html).toContain('Другая причина')
  expect(html).toContain('<button type="button">Отмена</button>')
  expect(html).toMatch(/<button[^>]*disabled[^>]*>Подтвердить<\/button>/)
  expect(confirm).not.toHaveBeenCalled()
})

test('на паузе видны причина, простой и доступны «Продолжил» и «Закончил»', () => {
  const initial = terminal.useTerminalStore.getInitialState()
  const shift = createDemoShift()
  const task = shift.tasks[0]
  const startedAt = shift.createdAt
  shift.activeOperation = {
    taskId: task.id, operatorId: 'op-01', startedAt, status: 'paused',
    pauses: [
      { reasonId: 'break', startedAt, endedAt: startedAt + 2000 },
      { reasonId: 'setup', startedAt: startedAt + 5000, endedAt: null },
    ],
  }
  vi.spyOn(terminal, 'useTerminalStore').mockImplementation(
    selector => selector({ ...initial, shift, selectedOperatorId: 'op-01' }),
  )
  vi.spyOn(Date, 'now').mockReturnValue(startedAt + 15000)
  try {
    const html = renderToStaticMarkup(<OperationPage task={task} backRef={null} onBack={() => {}} />)
    expect(html).toContain('На паузе')
    expect(html).toContain('Наладка')
    expect(html).toContain('00:03')
    expect(html).toContain('00:12')
    expect(html).toContain('00:10')
    expect(html).toContain('Продолжил')
    expect(html.match(/<button[^>]*disabled/g)).toHaveLength(2)
  } finally {
    vi.restoreAllMocks()
  }
})

test('до начала доступны возврат и запуск', () => {
  const task = createDemoShift().tasks[0]
  const html = renderToStaticMarkup(<OperationPage task={task} backRef={null} onBack={() => {}} />)
  expect(html).toContain('00:00')
  expect(html).toContain('Ожидает начала')
  expect(html.match(/<button[^>]*disabled/g)).toHaveLength(2)
  expect(html).toMatch(/<button type="button"><svg[^>]*.*Начал<\/button>/)
})

test('после восстановления открывается активное задание с прошедшим временем и блокировкой кнопок', () => {
  const initial = terminal.useTerminalStore.getInitialState()
  const shift = createDemoShift()
  const task = shift.tasks[1]
  const startedAt = shift.createdAt
  shift.activeOperation = { taskId: task.id, operatorId: 'op-01', startedAt, status: 'running', pauses: [] }
  vi.spyOn(terminal, 'useTerminalStore').mockImplementation(
    selector => selector({ ...initial, shift, selectedOperatorId: 'op-01' }),
  )
  vi.spyOn(Date, 'now').mockReturnValue(startedAt + 15000)
  try {
    const html = renderToStaticMarkup(<OperationsPage />).split('<div hidden')[0]
    expect(html).toContain(task.name)
    expect(html).toContain('В работе')
    expect(html).toContain('00:15')
    expect(html.match(/<button[^>]*disabled/g)).toHaveLength(2)
  } finally {
    vi.restoreAllMocks()
  }
})

test('окно превышения показывает зафиксированное время и отклонение, требует выбор причины', () => {
  const confirm = vi.fn()
  const snapshot = {
    taskId: 'demo', operatorId: 'op-01', startedAt: 0, finishedAt: 39_000, normMs: 30_000,
    workMs: 39_000, pauseMs: 0, pauses: [], goodCount: 12, rejectCount: 1,
  }
  const html = renderToStaticMarkup(
    <OvertimeReasonModal snapshot={snapshot} onConfirm={confirm} onDismiss={() => {}} />,
  )
  expect(html).toContain('00:30')
  expect(html).toContain('00:39')
  expect(html).toContain('+0,15 мин (+30%)')
  expect(html.match(/type="radio"/g)).toHaveLength(7)
  expect(html).toContain('Другая причина')
  expect(html).toContain('Отмена')
  expect(html).toMatch(/<button[^>]*disabled[^>]*>Завершить</)
  expect(confirm).not.toHaveBeenCalled()
})
