import { ArrowLeft } from 'lucide-react'
import { useEffect, useState, type Ref } from 'react'
import { pauseReasons } from '../../data/reasons'
import { OvertimeReasonModal } from '../../features/explain-overtime/OvertimeReasonModal/OvertimeReasonModal'
import { FinishOperationModal } from '../../features/finish-operation/FinishOperationModal/FinishOperationModal'
import { prepareFinish, requiresOvertimeReason } from '../../utils/finishOperation'
import { PauseReasonModal } from '../../features/pause-operation/PauseReasonModal/PauseReasonModal'
import { OperationActions } from '../../features/track-operation/OperationActions/OperationActions'
import { OperationTimer } from '../../features/track-operation/OperationTimer/OperationTimer'
import { useTerminalStore } from '../../store/useTerminalStore'
import type { FinishSnapshot, OperationTask } from '../../types/operation'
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
  const pause = useTerminalStore(state => state.pauseOperation)
  const resume = useTerminalStore(state => state.resumeOperation)
  const finish = useTerminalStore(state => state.finishOperation)
  const [finishStep, setFinishStep] = useState<'counts' | FinishSnapshot | null>(null)
  const [choosingReason, setChoosingReason] = useState(false)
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
  const open = active?.status === 'paused' ? active.pauses.at(-1) : undefined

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
              {open && <>
                <dt>Пауза</dt><dd>{formatDuration(Math.max(0, now - open.startedAt))}</dd>
                <dt>Причина</dt>
                <dd className={styles.reason}>
                  {open.comment ?? pauseReasons.find(item => item.id === open.reasonId)?.label}
                </dd>
              </>}
            </>}
          </dl>
        </div>
        {result
          ? <p>Годных {result.goodCount} · Брак {result.rejectCount}</p>
          : <OperationTimer status={active?.status ?? 'pending'} {...time} />}
      </div>
      {!result && <OperationActions
        status={active?.status ?? 'pending'}
        onStart={() => setError(!start(task.id))}
        onPause={() => setChoosingReason(true)}
        onResume={() => setError(!resume())}
        onFinish={() => setFinishStep('counts')}
      />}
      {finishStep === 'counts' && active && <FinishOperationModal
        task={task}
        onDismiss={() => setFinishStep(null)}
        onConfirm={counts => {
          const snapshot = prepareFinish(active, task.normMs, counts)
          if (snapshot && requiresOvertimeReason(snapshot)) {
            setFinishStep(snapshot)
            return null
          }
          if (!snapshot || !finish(snapshot)) return 'Не удалось завершить задание. Проверьте системное время.'
          onBack()
          return null
        }}
      />}
      {finishStep && finishStep !== 'counts' && active && <OvertimeReasonModal
        snapshot={finishStep}
        onDismiss={() => setFinishStep(null)}
        onConfirm={reason => {
          if (!finish(finishStep, reason)) return false
          onBack()
          return true
        }}
      />}
      {choosingReason && <PauseReasonModal
        onDismiss={() => setChoosingReason(false)}
        onConfirm={reason => {
          const at = Date.now()
          setNow(at)
          return pause(reason, at)
        }}
      />}
      {error && <p role="alert">Не удалось начать или продолжить задание. Проверьте системное время.</p>}
    </section>
  )
}
