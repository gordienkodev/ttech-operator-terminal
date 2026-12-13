import type { OperationStatus, OperationTask, ShiftState } from '../types/operation'

export function selectEvents(shift: ShiftState, taskId?: string) {
  const events = shift.events.filter(event =>
    event.shiftId === shift.id && (taskId === undefined || event.taskId === taskId),
  )
  return events.sort((a, b) => taskId === undefined ? b.at - a.at : a.at - b.at)
}

export function getOperationStatus(shift: ShiftState, taskId: string): OperationStatus {
  if (Object.hasOwn(shift.results, taskId)) return 'completed'
  return shift.activeOperation?.taskId === taskId ? shift.activeOperation.status : 'pending'
}

export function selectOperations(shift: ShiftState) {
  const todo: OperationTask[] = []
  const completed: OperationTask[] = []
  for (const task of shift.tasks) {
    const list = getOperationStatus(shift, task.id) === 'completed' ? completed : todo
    list.push(task)
  }
  const total = shift.tasks.length
  return {
    todo,
    completed,
    progress: {
      total,
      completed: completed.length,
      remaining: todo.length,
      percent: total ? completed.length / total * 100 : 0,
    },
  }
}
