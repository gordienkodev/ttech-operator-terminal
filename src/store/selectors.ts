import type { OperationStatus, OperationTask, ShiftState } from '../types/operation'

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
