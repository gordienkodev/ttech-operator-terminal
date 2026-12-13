import { CircleCheck, Pause, Play } from 'lucide-react'
import styles from './OperationActions.module.css'

interface Props {
  status: 'pending' | 'running' | 'paused'
  onStart: () => void
  onPause: () => void
  onResume: () => void
  onFinish: () => void
}

export function OperationActions({ status, onStart, onPause, onResume, onFinish }: Props) {
  const paused = status === 'paused'
  return (
    <div className={styles.actions}>
      <button type="button" disabled={status === 'running'} onClick={paused ? onResume : onStart}>
        <Play aria-hidden="true" /> {paused ? 'Продолжил' : 'Начал'}
      </button>
      <button type="button" className={styles.pause} disabled={status !== 'running'} onClick={onPause}>
        <Pause aria-hidden="true" /> Пауза
      </button>
      <button type="button" className={styles.finish} disabled={status === 'pending'} onClick={onFinish}>
        <CircleCheck aria-hidden="true" /> Закончил
      </button>
    </div>
  )
}
