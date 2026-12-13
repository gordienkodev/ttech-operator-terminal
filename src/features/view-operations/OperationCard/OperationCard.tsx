import { ChevronRight, CircleCheck, Clock3 } from 'lucide-react'
import type { OperationResult, OperationTask } from '../../../types/operation'
import styles from './OperationCard.module.css'

interface Props {
  task: OperationTask
  result?: OperationResult
  onOpen: (taskId: string, button: HTMLButtonElement) => void
}

export function OperationCard({ task, result, onOpen }: Props) {
  return (
    <button className={styles.card} type="button" onClick={event => onOpen(task.id, event.currentTarget)}>
      <span className={styles.code}>{task.code}</span>
      <span>
        <strong>{task.name}</strong>
        <span className={styles.line}>
          <Clock3 size={18} aria-hidden="true" /> Норма {task.normMs / 60_000} мин
        </span>
        {result && (
          <span className={styles.result}>
            <CircleCheck size={18} aria-hidden="true" />
            Годных {result.goodCount} · Брак {result.rejectCount}
          </span>
        )}
      </span>
      <ChevronRight className={styles.arrow} aria-hidden="true" />
    </button>
  )
}
