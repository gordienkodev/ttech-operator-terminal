import { useLayoutEffect, useRef, useState } from 'react'
import { normalizeOvertimeReason, overtimeReasons } from '../../../data/reasons'
import type { FinishSnapshot, ReasonSelection } from '../../../types/operation'
import { formatDuration } from '../../../utils/operationTime'
import styles from './OvertimeReasonModal.module.css'

interface Props {
  snapshot: FinishSnapshot
  onConfirm: (reason: ReasonSelection) => boolean
  onDismiss: () => void
}

const minutes = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 })
const percent = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1, roundingMode: 'ceil' })

export function OvertimeReasonModal({ snapshot, onConfirm, onDismiss }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [reasonId, setReasonId] = useState('')
  const [comment, setComment] = useState('')
  const [error, setError] = useState(false)
  const reason = normalizeOvertimeReason({ reasonId, comment })
  const { workMs, normMs } = snapshot
  const deviation = workMs - normMs

  useLayoutEffect(() => {
    const element = dialog.current!
    element.showModal()
    return () => element.close()
  }, [])

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="overtime-title" onCancel={onDismiss}>
      <h2 id="overtime-title">Причина превышения нормы</h2>
      <div className={styles.body}>
        <dl className={styles.summary}>
          <div><dt>Норма</dt><dd>{formatDuration(normMs)}</dd></div>
          <div><dt>Фактически</dt><dd>{formatDuration(workMs)}</dd></div>
          <div>
            <dt>Превышение</dt>
            <dd>+{minutes.format(deviation / 60_000)} мин (+{percent.format(deviation / normMs * 100)}%)</dd>
          </div>
        </dl>
        <div className={styles.options}>
          {overtimeReasons.map(({ id, label }) => (
            <label key={id}>
              <input type="radio" name="overtime-reason" value={id}
                checked={reasonId === id} onChange={() => setReasonId(id)} />
              {label}
            </label>
          ))}
        </div>
        <label className={styles.comment}>
          {reasonId === 'other' ? 'Укажите причину (обязательно)' : 'Комментарий (необязательно)'}
          <textarea required={reasonId === 'other'} rows={2} value={comment}
            onChange={event => setComment(event.target.value)} />
        </label>
        {error && <p role="alert">Не удалось завершить операцию. Отмените ввод и повторите завершение.</p>}
      </div>
      <footer>
        <button type="button" onClick={onDismiss}>Отмена</button>
        <button type="button" disabled={!reason} onClick={() => {
          if (reason && !onConfirm(reason)) setError(true)
        }}>Завершить</button>
      </footer>
    </dialog>
  )
}
