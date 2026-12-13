import { useLayoutEffect, useRef, useState } from 'react'
import type { OperationTask, ProductionCounts } from '../../../types/operation'
import { QuantityStepper } from '../QuantityStepper/QuantityStepper'
import styles from './FinishOperationModal.module.css'

interface Props {
  task: OperationTask
  onDismiss: () => void
  onConfirm: (counts: ProductionCounts) => string | null
}

export function FinishOperationModal({ task, onDismiss, onConfirm }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [goodCount, setGoodCount] = useState(0)
  const [rejectCount, setRejectCount] = useState(0)
  const [error, setError] = useState<string | null>(null)

  useLayoutEffect(() => {
    const element = dialog.current!
    element.showModal()
    return () => element.close()
  }, [])

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="finish-title" onCancel={onDismiss}>
      <header>
        <h2 id="finish-title">Завершение операции</h2>
        <p>№{task.code} · {task.name}</p>
      </header>
      <QuantityStepper label="Годные детали" value={goodCount} onChange={setGoodCount} />
      <QuantityStepper label="Брак" reject value={rejectCount} onChange={setRejectCount} />
      {error && <p role="alert">{error}</p>}
      <footer>
        <button type="button" onClick={onDismiss}>Отмена</button>
        <button type="button" onClick={() => setError(onConfirm({ goodCount, rejectCount }))}>
          Завершить
        </button>
      </footer>
    </dialog>
  )
}
