import { create } from 'zustand'
import { persist, type PersistStorage } from 'zustand/middleware'
import { findOperator } from '../data/operators'

const version = 1

interface OperatorData {
  selectedOperatorId: string | null
}

interface TerminalState extends OperatorData {
  shift: { activeOperation: { taskId: string } | null }
  storageWarning: string | null
  selectOperator: (id: string) => boolean
}

export function createTerminalStore(getStorage = () => window.localStorage) {
  const storage: PersistStorage<OperatorData> = {
    getItem(key) {
      try {
        const raw = getStorage().getItem(key)
        if (raw === null) return null
        const saved = JSON.parse(raw)
        if (saved?.version === version) {
          return { version, state: { selectedOperatorId: saved.state?.selectedOperatorId ?? null } }
        }
      } catch {
        // Недоступное или повреждённое хранилище требует нового выбора.
      }
      return { version, state: { selectedOperatorId: null } }
    },
    setItem(key, value) {
      getStorage().setItem(key, JSON.stringify(value))
    },
    removeItem(key) {
      getStorage().removeItem(key)
    },
  }

  return create<TerminalState>()((set, get, api) =>
    persist<TerminalState, [], [], OperatorData>(
      (save) => ({
        selectedOperatorId: null,
        shift: { activeOperation: null },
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
      }),
      {
        name: 'ttech-operator-terminal',
        version,
        storage,
        partialize: ({ selectedOperatorId }) => ({ selectedOperatorId }),
        merge(saved, current) {
          if (saved === undefined) return current
          const operator = findOperator((saved as OperatorData).selectedOperatorId)
          return {
            ...current,
            selectedOperatorId: operator?.id ?? null,
            storageWarning: operator ? null : 'Не удалось восстановить оператора. Выберите его заново.',
          }
        },
      },
    )(set, get, api),
  )
}

export const useTerminalStore = createTerminalStore()
