import { CircleCheck } from 'lucide-react'
import type { OperationTask } from '../../../types/operation'
import styles from './CompletedOperationBanner.module.css'

export function CompletedOperationBanner({ task }: { task: OperationTask }) {
  return (
    <header className={styles.banner}>
      <p className={styles.status}>
        <CircleCheck size={28} aria-hidden="true" />
        Выполнено
      </p>
      <h2>№{task.code} · {task.name}</h2>
    </header>
  )
}
