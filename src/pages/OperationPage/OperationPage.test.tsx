import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'
import { createDemoShift } from '../../data/demoOperations'
import { OperationPage } from './OperationPage'
import { OperationsPage } from '../OperationsPage/OperationsPage'
import * as terminal from '../../store/useTerminalStore'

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
    expect(html.match(/<button[^>]*disabled/g)).toHaveLength(4)
  } finally {
    vi.restoreAllMocks()
  }
})
