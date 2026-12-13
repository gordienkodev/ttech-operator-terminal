import { formatDuration } from '../../../utils/operationTime'
import styles from './OperationTimer.module.css'

interface Props {
  status: 'pending' | 'running' | 'paused'
  workMs: number
  percent: number
  exceeded: boolean
  significant: boolean
}

const labels = { pending: 'Ожидает начала', running: 'В работе', paused: 'На паузе' }

export function OperationTimer({ status, workMs, percent, exceeded, significant }: Props) {
  return (
    <div className={styles.timer} data-status={status} data-exceeded={exceeded} data-significant={significant}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="47" stroke="var(--color-bg)" />
        <circle cx="50" cy="50" r="47" pathLength="100" stroke="var(--ring-color)"
          strokeDasharray="100" strokeDashoffset={100 - percent} transform="rotate(-90 50 50)" />
      </svg>
      <span>{labels[status]}{exceeded && <><br />Норма превышена</>}</span>
      <strong role="timer" aria-label="Рабочее время" data-hours={workMs >= 3_600_000}>
        {formatDuration(workMs)}
      </strong>
    </div>
  )
}
