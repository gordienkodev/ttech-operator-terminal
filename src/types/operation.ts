export type OperationStatus = 'pending' | 'running' | 'paused' | 'completed'

export interface OperationTask {
  id: string
  code: string
  name: string
  normMs: number
}

export interface ProductionCounts {
  goodCount: number
  rejectCount: number
}

// В сохранениях ранних этапов есть только количество и ID задания.
export interface LegacyResult extends ProductionCounts {
  taskId: string
}

export interface FinishSnapshot extends ProductionCounts {
  taskId: string
  operatorId: string
  startedAt: number
  finishedAt: number
  normMs: number
  workMs: number
  pauseMs: number
  pauses: PauseInterval[]
}

export interface CompletedResult extends FinishSnapshot {
  overtimeReason?: ReasonSelection
}

export type OperationResult = LegacyResult | CompletedResult

export interface ReasonSelection {
  reasonId: string
  comment?: string
}

export interface PauseInterval extends ReasonSelection {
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

interface EventBase {
  id: string
  shiftId: string
  taskId: string
  operatorId: string
  at: number
}

export type ShiftEventPayload =
  | { type: 'started' }
  | { type: 'paused', reason: ReasonSelection }
  | { type: 'resumed', pauseMs: number }
  | { type: 'finished' }

export type ShiftEvent = EventBase & ShiftEventPayload

export interface ShiftState {
  id: string
  createdAt: number
  tasks: OperationTask[]
  activeOperation: ActiveOperation | null
  events: ShiftEvent[]
  results: Record<string, OperationResult>
}
