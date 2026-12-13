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

export interface PauseInterval {
  reasonId: string
  comment?: string
  startedAt: number
  endedAt: number | null
}

export interface ActiveOperation {
  taskId: string
  operatorId: string
  startedAt: number
  status: 'running' | 'paused'
  pauses: PauseInterval[]
}

export interface ShiftEvent {
  id: string
  shiftId: string
  taskId: string
  operatorId: string
  at: number
  type: 'started'
}

export interface ShiftState {
  id: string
  createdAt: number
  tasks: OperationTask[]
  activeOperation: ActiveOperation | null
  events: ShiftEvent[]
  results: Record<string, OperationResult>
}
