import { ArrowLeft } from 'lucide-react'
import { useEffect, useState, type Ref } from 'react'
import { OperationActions } from '../../features/track-operation/OperationActions/OperationActions'
import { OperationTimer } from '../../features/track-operation/OperationTimer/OperationTimer'
import { useTerminalStore } from '../../store/useTerminalStore'
import type { OperationTask } from '../../types/operation'
import { formatDuration, operationTime } from '../../utils/operationTime'
import styles from './OperationPage.module.css'

interface Props {
  task: OperationTask
  onBack: () => void
  backRef: Ref<HTMLButtonElement>
}

export function OperationPage({ task, onBack, backRef }: Props) {
  const active = useTerminalStore(state => state.shift.activeOperation)
  const result = useTerminalStore(state => state.shift.results[task.id])
  const start = useTerminalStore(state => state.startOperation)
  const [now, setNow] = useState(Date.now)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!active) return
    const refresh = () => setNow(Date.now())
    const interval = window.setInterval(refresh, 1000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [active])

  const time = operationTime(active, now, task.normMs)

  return (
    <section className={styles.page}>
      <button className={styles.back} type="button" ref={backRef} disabled={!!active} onClick={onBack}>
        <ArrowLeft aria-hidden="true" /> К списку заданий
      </button>
      <div className={styles.panel}>
        <div>
          <h2>№{task.code} · {task.name}</h2>
          <dl>
            <dt>Норма</dt>
            <dd>{task.normMs % 60_000 === 0 ? task.normMs / 60_000 + ' мин' : formatDuration(task.normMs)}</dd>
            {active && <>
              <dt>Начало</dt><dd>{new Date(active.startedAt).toLocaleTimeString('ru-RU')}</dd>
              <dt>Простой</dt><dd>{formatDuration(time.pauseMs)}</dd>
            </>}
          </dl>
        </div>
        {result
          ? <p>Годных {result.goodCount} · Брак {result.rejectCount}</p>
          : <OperationTimer status={active?.status ?? 'pending'} {...time} />}
      </div>
      {!result && <OperationActions canStart={!active} onStart={() => setError(!start(task.id))} />}
      {error && <p role="alert">Не удалось начать задание. Проверьте системное время.</p>}
    </section>
  )
}
