import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'
import { createDemoShift } from '../../data/demoOperations'
import type { CompletedResult, OperationResult } from '../../types/operation'
import { OvertimeReasonModal } from '../../features/explain-overtime/OvertimeReasonModal/OvertimeReasonModal'
import { FinishOperationModal } from '../../features/finish-operation/FinishOperationModal/FinishOperationModal'
import { PauseReasonModal } from '../../features/pause-operation/PauseReasonModal/PauseReasonModal'
import { OperationPage } from './OperationPage'
import { OperationsPage } from '../OperationsPage/OperationsPage'
import * as terminal from '../../store/useTerminalStore'

const completed: CompletedResult = {
  taskId: createDemoShift().tasks[0].id, operatorId: 'op-01',
  startedAt: 0, finishedAt: 49_000, normMs: 30_000, workMs: 39_000, pauseMs: 10_000,
  pauses: [{ reasonId: 'break', startedAt: 10_000, endedAt: 20_000 }],
  goodCount: 12, rejectCount: 1,
  overtimeReason: { reasonId: 'material', comment: 'Проверка материала' },
}

function renderResult(result: OperationResult, selectedOperatorId = 'op-01') {
  const initial = terminal.useTerminalStore.getInitialState()
  const shift = createDemoShift()
  shift.results[result.taskId] = result
  const mock = vi.spyOn(terminal, 'useTerminalStore').mockImplementation(
    selector => selector({ ...initial, shift, selectedOperatorId }),
  )
  try {
    return renderToStaticMarkup(<OperationPage task={shift.tasks[0]} backRef={null} onBack={() => {}} />)
  } finally {
    mock.mockRestore()
  }
}

test('завершённое задание показывает сохранённый результат, автора и только возврат', () => {
  const html = renderResult(completed, 'op-02')
  const task = createDemoShift().tasks[0]
  expect(html.match(/Выполнено/g)).toHaveLength(1)
  expect(html).toContain(`<h2>№${task.code} · ${task.name}</h2>`)
  expect(html).toContain('Иванов И. И.')
  expect(html).toContain('Годные</dt><dd>12</dd>')
  expect(html).toContain('Брак</dt><dd>1</dd>')
  expect(html).toContain('Норма</dt><dd>00:30</dd>')
  expect(html).toContain('Рабочее время</dt><dd>00:39</dd>')
  expect(html).toContain('Простой</dt><dd>00:10</dd>')
  expect(html).toContain('+0,15 мин (+30%)')
  expect(html).toContain(new Date(completed.startedAt).toLocaleTimeString('ru-RU'))
  expect(html).toContain(new Date(completed.finishedAt).toLocaleTimeString('ru-RU'))
  expect(html).toContain('Особенности материала')
  expect(html).toContain('Проверка материала')
  expect(html.match(/<button/g)).toHaveLength(1)
  expect(html).toContain('К списку заданий')
  expect(html).not.toMatch(/disabled|role="timer"|<dialog/)
})

test('без превышения скрыты причина, комментарий и имя текущего оператора', () => {
  const html = renderResult({ ...completed, finishedAt: 34_000, workMs: 24_000, overtimeReason: undefined })
  expect(html).toContain('−0,1 мин (−20%)')
  expect(html).not.toMatch(/Причина|Комментарий|Выполнил|Иванов/)
  expect(renderResult({ ...completed, finishedAt: 40_000, workMs: 30_000, overtimeReason: undefined }))
    .toContain('По норме')
})

test('старое сохранение показывает выпуск без вымышленных времени и автора', () => {
  const html = renderResult({ taskId: completed.taskId, goodCount: 8, rejectCount: 0 })
  expect(html).toContain('Годные</dt><dd>8</dd>')
  expect(html).toContain('Брак</dt><dd>0</dd>')
  expect(html).not.toMatch(/Выполнил|Рабочее время|Начал|Простой/)
})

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
  expect(html).not.toContain('Выполнено')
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
