import type { OperationTask, ShiftState } from '../../../types/operation'
import { OperationCard } from '../OperationCard/OperationCard'
import styles from './OperationList.module.css'

interface Props {
  tasks: OperationTask[]
  results: ShiftState['results']
  emptyMessage: string
  onOpen: (taskId: string, button: HTMLButtonElement) => void
}

export function OperationList({ tasks, results, emptyMessage, onOpen }: Props) {
  if (!tasks.length) return <p className={styles.empty} role="status">{emptyMessage}</p>

  return (
    <ul className={styles.list}>
      {tasks.map(task => (
        <li key={task.id}>
          <OperationCard task={task} result={results[task.id]} onOpen={onOpen} />
        </li>
      ))}
    </ul>
  )
}
