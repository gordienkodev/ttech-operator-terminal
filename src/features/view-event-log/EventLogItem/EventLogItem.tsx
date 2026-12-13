import { CircleCheck, CirclePause, CirclePlay, StepForward } from 'lucide-react'
import { findOperator } from '../../../data/operators'
import { overtimeReasons, pauseReasons } from '../../../data/reasons'
import type { OperationResult, OperationTask, ReasonSelection, ShiftEvent } from '../../../types/operation'
import { formatDuration } from '../../../utils/operationTime'
import styles from './EventLogItem.module.css'

interface Props {
  event: ShiftEvent
  task?: OperationTask
  result?: OperationResult
}

const timestamp = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'short', timeStyle: 'medium' })
const actions = {
  started: { label: 'Начал', Icon: CirclePlay },
  paused: { label: 'Пауза', Icon: CirclePause },
  resumed: { label: 'Продолжил', Icon: StepForward },
  finished: { label: 'Закончил', Icon: CircleCheck },
}

function formatReason(reason: ReasonSelection, reasons: typeof pauseReasons) {
  const label = reasons.find(item => item.id === reason.reasonId)?.label ?? reason.reasonId
  return reason.comment ? label + ' — ' + reason.comment : label
}

function eventDetails(event: ShiftEvent, result?: OperationResult) {
  switch (event.type) {
    case 'started':
      return null
    case 'paused':
      return formatReason(event.reason, pauseReasons)
    case 'resumed':
      return 'Простой ' + formatDuration(event.pauseMs)
    case 'finished': {
      if (!result) return null
      const counts = `Годных ${result.goodCount} · Брак ${result.rejectCount}`
      if (!('workMs' in result)) return counts
      const reason = result.overtimeReason
      return <>
        {counts} · Рабочее время {formatDuration(result.workMs)}
        {reason && <p>Причина превышения нормы — {formatReason(reason, overtimeReasons)}</p>}
      </>
    }
  }
}

export function EventLogItem({ event, task, result }: Props) {
  const { label, Icon } = actions[event.type]
  const details = eventDetails(event, result)
  return (
    <li className={styles.item}>
      <time dateTime={new Date(event.at).toISOString()}>{timestamp.format(event.at)}</time>
      <strong className={styles[event.type]}><Icon aria-hidden="true" />{label}</strong>
      <span>{task ? `№${task.code} · ${task.name}` : event.taskId}</span>
      <span>{findOperator(event.operatorId)?.name ?? event.operatorId}</span>
      {details && <div className={styles.details}>{details}</div>}
    </li>
  )
}
