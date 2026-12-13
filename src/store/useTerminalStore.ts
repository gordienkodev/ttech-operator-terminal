import { create } from 'zustand'
import { persist, type PersistStorage } from 'zustand/middleware'
import { findOperator } from '../data/operators'
import { createDemoShift } from '../data/demoOperations'
import { normalizeOvertimeReason, normalizePauseReason } from '../data/reasons'
import type { ActiveOperation, CompletedResult, FinishSnapshot, ReasonSelection, ShiftEventPayload, ShiftState } from '../types/operation'
import { matchesSnapshot, prepareFinish, requiresOvertimeReason } from '../utils/finishOperation'
import { isValidShift } from './isValidShift'
import { getOperationStatus } from './selectors'

const version = 1

interface TerminalData {
  selectedOperatorId: string | null
  shift: ShiftState
}

interface TerminalState extends TerminalData {
  storageWarning: string | null
  selectOperator: (id: string) => boolean
  pauseOperation: (reason: ReasonSelection, now?: number) => boolean
  resumeOperation: (now?: number) => boolean
  startOperation: (taskId: string, now?: number) => boolean
  finishOperation: (snapshot: FinishSnapshot, reason?: ReasonSelection) => boolean
}

export function createTerminalStore(getStorage = () => window.localStorage) {
  const initialShift = createDemoShift()
  const storage: PersistStorage<TerminalData> = {
    getItem(key) {
      try {
        const raw = getStorage().getItem(key)
        if (raw === null) return null
        const saved = JSON.parse(raw)
        const shift = saved?.state?.shift
        // До этапа 4 у смены не было журнала.
        if (shift?.activeOperation === null && shift.events === undefined) shift.events = []
        if (saved?.version === version && (shift === undefined ||
          (isValidShift(shift) && (!shift.activeOperation ||
            shift.activeOperation.operatorId === saved.state.selectedOperatorId)))) {
          return { version, state: {
            selectedOperatorId: saved.state?.selectedOperatorId ?? null,
            shift: shift ?? initialShift,
          } }
        }
      } catch {
        // Недоступное или повреждённое хранилище требует нового выбора.
      }
      return { version, state: { selectedOperatorId: null, shift: initialShift } }
    },
    setItem(key, value) {
      getStorage().setItem(key, JSON.stringify(value))
    },
    removeItem(key) {
      getStorage().removeItem(key)
    },
  }

  return create<TerminalState>()((set, get, api) =>
    persist<TerminalState, [], [], TerminalData>(
      (save) => {
        function record(activeOperation: ActiveOperation, at: number,
          event: Exclude<ShiftEventPayload, { type: 'finished' }> | { type: 'finished', result: CompletedResult }) {
          const { shift, selectedOperatorId } = get()
          const { taskId, operatorId } = activeOperation
          if (operatorId !== selectedOperatorId || !Number.isSafeInteger(at) || at > 8.64e15 ||
              at < (shift.events.at(-1)?.at ?? shift.createdAt)) return false

          const entry = {
            id: shift.id + ':' + shift.events.length,
            shiftId: shift.id, taskId, operatorId, at,
            ...(event.type === 'finished' ? { type: event.type } : event),
          }
          const next = event.type === 'finished'
            ? { activeOperation: null, results: { ...shift.results, [taskId]: event.result } }
            : { activeOperation }
          try {
            save({
              shift: { ...shift, ...next, events: [...shift.events, entry] },
              storageWarning: null,
            })
          } catch {
            set({ storageWarning: 'Действие не сохранено. При обновлении страницы данные будут потеряны.' })
          }
          return true
        }

        return {
          selectedOperatorId: null,
          shift: initialShift,
          storageWarning: null,
          selectOperator(id) {
            if (get().shift.activeOperation || !findOperator(id)) return false
            try {
              save({ selectedOperatorId: id, storageWarning: null })
            } catch {
              // Обновляем предупреждение без повторной записи через persist.
              set({ storageWarning: 'Выбор не сохранён. После обновления страницы проверьте оператора.' })
            }
            return true
          },
          startOperation(taskId, now = Date.now()) {
            const { selectedOperatorId: operatorId, shift } = get()
            if (!operatorId || !findOperator(operatorId) || shift.activeOperation ||
                !shift.tasks.some(task => task.id === taskId) ||
                getOperationStatus(shift, taskId) !== 'pending') return false
            return record(
              { taskId, operatorId, startedAt: now, status: 'running', pauses: [] },
              now, { type: 'started' },
            )
          },
          finishOperation(snapshot, reason) {
            const { shift } = get()
            const active = shift.activeOperation
            const task = shift.tasks.find(item => item.id === snapshot.taskId)
            if (!active || !task || shift.results[task.id]) return false
            const result: CompletedResult | null = prepareFinish(active, task.normMs, snapshot, snapshot.finishedAt)
            if (!result || !matchesSnapshot(result, snapshot)) return false
            if (requiresOvertimeReason(result)) {
              const selection = normalizeOvertimeReason(reason)
              if (!selection) return false
              result.overtimeReason = selection
            } else if (reason !== undefined) return false
            return record(active, result.finishedAt, { type: 'finished', result })
          },
          pauseOperation(selection, now = Date.now()) {
            const active = get().shift.activeOperation
            const reason = normalizePauseReason(selection)
            if (active?.status !== 'running' || !reason) return false
            const pauses = [...active.pauses, { ...reason, startedAt: now, endedAt: null }]
            return record({ ...active, status: 'paused', pauses }, now, { type: 'paused', reason })
          },
          resumeOperation(now = Date.now()) {
            const active = get().shift.activeOperation
            const open = active?.pauses.at(-1)
            if (active?.status !== 'paused' || open?.endedAt !== null || now < open.startedAt) return false
            const pauses = [...active.pauses.slice(0, -1), { ...open, endedAt: now }]
            return record({ ...active, status: 'running', pauses }, now, {
              type: 'resumed', pauseMs: now - open.startedAt,
            })
          },
        }
      },
      {
        name: 'ttech-operator-terminal',
        version,
        storage,
        partialize: ({ selectedOperatorId, shift }) => ({ selectedOperatorId, shift }),
        merge(saved, current) {
          if (saved === undefined) return current
          const data = saved as TerminalData
          const operator = findOperator(data.selectedOperatorId)
          return {
            ...current,
            selectedOperatorId: operator?.id ?? null,
            shift: operator ? data.shift : initialShift,
            storageWarning: operator ? null : 'Не удалось восстановить данные терминала. Выберите оператора заново.',
          }
        },
      },
    )(set, get, api),
  )
}

export const useTerminalStore = createTerminalStore()
