import { findOperator } from '../../../data/operators'
import { overtimeReasons } from '../../../data/reasons'
import type { OperationResult, OperationTask } from '../../../types/operation'
import { formatDeviation, formatDuration } from '../../../utils/operationTime'
import { CompletedOperationBanner } from '../CompletedOperationBanner/CompletedOperationBanner'
import styles from './CompletedOperationView.module.css'

interface Props {
  task: OperationTask
  result: OperationResult
  currentOperatorId: string | null
}

const timestamp = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'short', timeStyle: 'medium' })

export function CompletedOperationView({ task, result, currentOperatorId }: Props) {
  const details = 'workMs' in result ? result : null
  const reason = details?.overtimeReason

  return (
    <article className={styles.view}>
      <CompletedOperationBanner task={task} />
      <div className={styles.panel}>
        {details && details.operatorId !== currentOperatorId && (
          <p>Выполнил {findOperator(details.operatorId)?.name ?? details.operatorId}</p>
        )}
        <dl className={styles.metrics}>
          <div className={styles.good}><dt>Годные</dt><dd>{result.goodCount}</dd></div>
          <div className={styles.reject}><dt>Брак</dt><dd>{result.rejectCount}</dd></div>
          <div><dt>Норма</dt><dd>{formatDuration(details?.normMs ?? task.normMs)}</dd></div>
          {details && <>
            <div><dt>Рабочее время</dt><dd>{formatDuration(details.workMs)}</dd></div>
            <div><dt>Простой</dt><dd>{formatDuration(details.pauseMs)}</dd></div>
            <div className={reason ? styles.exceeded : undefined}>
              <dt>Отклонение от нормы</dt><dd>{formatDeviation(details.workMs, details.normMs)}</dd>
            </div>
            <div><dt>Начало</dt><dd>{timestamp.format(details.startedAt)}</dd></div>
            <div><dt>Завершение</dt><dd>{timestamp.format(details.finishedAt)}</dd></div>
          </>}
        </dl>
        {!details && <p>Время выполнения и оператор не сохранены.</p>}
        {reason && (
          <dl className={styles.reason}>
            <dt>Причина превышения нормы</dt>
            <dd>{overtimeReasons.find(item => item.id === reason.reasonId)?.label ?? reason.reasonId}</dd>
            {reason.comment && <><dt>Комментарий</dt><dd>{reason.comment}</dd></>}
          </dl>
        )}
      </div>
    </article>
  )
}
