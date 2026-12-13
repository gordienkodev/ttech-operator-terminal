import { useLayoutEffect, useRef, useState } from 'react'
import { normalizePauseReason, pauseReasons } from '../../../data/reasons'
import type { ReasonSelection } from '../../../types/operation'
import styles from './PauseReasonModal.module.css'

interface Props {
  onConfirm: (reason: ReasonSelection) => boolean
  onDismiss: () => void
}

export function PauseReasonModal({ onConfirm, onDismiss }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [reasonId, setReasonId] = useState('')
  const [comment, setComment] = useState('')
  const [error, setError] = useState(false)
  const reason = normalizePauseReason({ reasonId, comment })

  useLayoutEffect(() => {
    const element = dialog.current!
    element.showModal()
    return () => element.close()
  }, [])

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="pause-title" onCancel={onDismiss}>
      <h2 id="pause-title">Причина паузы</h2>
      <div className={styles.body}>
        <div className={styles.options}>
          {pauseReasons.map(({ id, label }) => (
            <label key={id}>
              <input type="radio" name="pause-reason" value={id}
                checked={reasonId === id} onChange={() => setReasonId(id)} />
              {label}
            </label>
          ))}
        </div>
        {reasonId === 'other' && (
          <label className={styles.comment}>
            Укажите причину
            <textarea required rows={2} value={comment} onChange={event => setComment(event.target.value)} />
          </label>
        )}
        {error && <p role="alert">Не удалось поставить на паузу. Проверьте системное время.</p>}
      </div>
      <footer>
        <button type="button" onClick={onDismiss}>Отмена</button>
        <button type="button" disabled={!reason} onClick={() => {
          if (!reason) return
          if (onConfirm(reason)) onDismiss()
          else setError(true)
        }}>Подтвердить</button>
      </footer>
    </dialog>
  )
}
