import { Check, ChevronRight, UserRound } from 'lucide-react'
import { useLayoutEffect, useRef } from 'react'
import { operators } from '../../../data/operators'
import { useTerminalStore } from '../../../store/useTerminalStore'
import styles from './OperatorSelectModal.module.css'

interface OperatorSelectModalProps {
  onDismiss: () => void
}

export function OperatorSelectModal({ onDismiss }: OperatorSelectModalProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const selectedId = useTerminalStore((state) => state.selectedOperatorId)
  const selectOperator = useTerminalStore((state) => state.selectOperator)
  const warning = useTerminalStore((state) => state.storageWarning)

  useLayoutEffect(() => {
    const element = dialog.current!
    element.showModal()
    return () => element.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby="operator-title"
      onCancel={(event) => {
        event.preventDefault()
        if (selectedId) onDismiss()
      }}
    >
      <h2 id="operator-title" className={styles.title}>Выберите оператора</h2>
      {warning && <p className={styles.warning} role="alert">{warning}</p>}
      <div className={styles.list}>
        {operators.map(({ id, name }) => {
          const current = id === selectedId
          const Icon = current ? Check : ChevronRight
          return (
            <button
              key={id}
              type="button"
              className={styles.option}
              aria-current={current}
              onClick={() => {
                if (selectOperator(id)) onDismiss()
              }}
            >
              <UserRound aria-hidden="true" />
              {name}
              <Icon aria-hidden="true" />
            </button>
          )
        })}
        {selectedId && (
          <button type="button" className={styles.cancel} onClick={onDismiss}>
            Отмена
          </button>
        )}
      </div>
    </dialog>
  )
}
