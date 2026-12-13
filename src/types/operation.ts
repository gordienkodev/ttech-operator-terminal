export type OperationStatus = 'pending' | 'running' | 'paused' | 'completed'

export interface OperationTask {
  id: string
  code: string
  name: string
  normMs: number
}

export interface OperationResult {
  taskId: string
  goodCount: number
  rejectCount: number
}

export interface ShiftState {
  id: string
  createdAt: number
  tasks: OperationTask[]
  activeOperation: { taskId: string, status: 'running' | 'paused' } | null
  results: Record<string, OperationResult>
}
