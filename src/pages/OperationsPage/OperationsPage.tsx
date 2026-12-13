import { OperationPage } from '../OperationPage/OperationPage'
import { useLayoutEffect, useRef, useState } from 'react'
import { EventLog } from '../../features/view-event-log/EventLog/EventLog'
import { OperationList } from '../../features/view-operations/OperationList/OperationList'
import { OperationTabs, type OperationTab } from '../../features/view-operations/OperationTabs/OperationTabs'
import { ShiftProgress } from '../../features/view-operations/ShiftProgress/ShiftProgress'
import { selectOperations } from '../../store/selectors'
import { useTerminalStore } from '../../store/useTerminalStore'
import styles from './OperationsPage.module.css'

export function OperationsPage() {
  const shift = useTerminalStore(state => state.shift)
  const [tab, setTab] = useState<OperationTab>('todo')
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null)
  const origin = useRef<{ button: HTMLButtonElement, scrollY: number } | null>(null)
  const back = useRef<HTMLButtonElement>(null)
  const taskId = shift.activeOperation?.taskId ?? selectedTaskId
  const selected = shift.tasks.find(task => task.id === taskId)
  const operations = selectOperations(shift)

  useLayoutEffect(() => {
    if (selected) {
      window.scrollTo(0, 0)
      back.current?.focus({ preventScroll: true })
    } else if (origin.current) {
      window.scrollTo(0, origin.current.scrollY)
      origin.current.button.focus({ preventScroll: true })
      origin.current = null
    }
  }, [selected])

  return (
    <>
      {selected && (
        <OperationPage task={selected} backRef={back} onBack={() => setSelectedTaskId(null)} />
      )}
      <div hidden={!!selected}>
        <div className={styles.page}>
          <ShiftProgress {...operations.progress} />
          <OperationTabs
            current={tab}
            todo={operations.todo.length}
            completed={operations.completed.length}
            onChange={setTab}
          />
          <OperationList
            tasks={operations[tab]}
            results={shift.results}
            emptyMessage={tab === 'completed' ? 'Нет выполненных операций'
              : operations.progress.total ? 'Все задания выполнены' : 'Нет заданий'}
            onOpen={(id, button) => {
              origin.current = { button, scrollY: window.scrollY }
              setSelectedTaskId(id)
            }}
          />
          <EventLog shift={shift} />
        </div>
      </div>
    </>
  )
}
