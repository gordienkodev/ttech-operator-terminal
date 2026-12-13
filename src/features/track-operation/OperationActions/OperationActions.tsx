import { CircleCheck, Pause, Play } from 'lucide-react'
import styles from './OperationActions.module.css'

interface Props {
  canStart: boolean
  onStart: () => void
}

export function OperationActions({ canStart, onStart }: Props) {
  return (
    <div className={styles.actions}>
      <button type="button" disabled={!canStart} onClick={onStart}>
        <Play aria-hidden="true" /> Начал
      </button>
      <button type="button" disabled>
        <Pause aria-hidden="true" /> Пауза
      </button>
      <button type="button" disabled>
        <CircleCheck aria-hidden="true" /> Закончил
      </button>
    </div>
  )
}
