import { ChevronDown } from 'lucide-react'
import { selectEvents } from '../../../store/selectors'
import type { ShiftState } from '../../../types/operation'
import { EventLogItem } from '../EventLogItem/EventLogItem'
import styles from './EventLog.module.css'

interface Props {
  shift: ShiftState
  taskId?: string
}

export function EventLog({ shift, taskId }: Props) {
  const events = selectEvents(shift, taskId)
  const content = events.length ? (
    <ol>
      {events.map(event => (
        <EventLogItem
          key={event.id}
          event={event}
          task={shift.tasks.find(task => task.id === event.taskId)}
          result={shift.results[event.taskId]}
        />
      ))}
    </ol>
  ) : <p className={styles.empty}>Отметок пока нет</p>

  if (taskId !== undefined) {
    return (
      <section className={styles.log}>
        <h3 className={styles.heading}>Отметки по операции</h3>
        {content}
      </section>
    )
  }

  return (
    <details className={styles.log} open>
      <summary className={styles.heading}>
        Отметки за смену ({events.length})
        <ChevronDown aria-hidden="true" />
      </summary>
      {content}
    </details>
  )
}
