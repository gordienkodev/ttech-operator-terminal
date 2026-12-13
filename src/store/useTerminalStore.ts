import { create } from 'zustand'
import { persist, type PersistStorage } from 'zustand/middleware'
import { findOperator } from '../data/operators'
import { createDemoShift } from '../data/demoOperations'
import type { ShiftState } from '../types/operation'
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
  startOperation: (taskId: string, now?: number) => boolean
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
      (save) => ({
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
              getOperationStatus(shift, taskId) !== 'pending' ||
              !Number.isSafeInteger(now) || now > 8.64e15 || now < shift.createdAt ||
              now < (shift.events.at(-1)?.at ?? 0)) return false

          const event = {
            id: shift.id + ':' + shift.events.length,
            shiftId: shift.id, taskId, operatorId, at: now, type: 'started' as const,
          }
          try {
            save({
              shift: {
                ...shift,
                activeOperation: { taskId, operatorId, startedAt: now, status: 'running', pauses: [] },
                events: [...shift.events, event],
              },
              storageWarning: null,
            })
          } catch {
            set({ storageWarning: 'Начало операции не сохранено. При обновлении страницы данные будут потеряны.' })
          }
          return true
        },
      }),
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
