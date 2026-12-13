import { Layers, SquareCheck } from 'lucide-react'
import type { selectOperations } from '../../../store/selectors'
import styles from './ShiftProgress.module.css'

type Progress = ReturnType<typeof selectOperations>['progress']

const operations = new Intl.PluralRules('ru')

export function ShiftProgress({ total, completed, remaining, percent }: Progress) {
  const form = operations.select(total)
  const noun = form === 'one' ? 'операции' : 'операций'

  return (
    <section className={styles.panel} aria-labelledby="shift-title">
      <div className={styles.ring} aria-hidden="true">
        <svg viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="46" />
          {percent > 0 && (
            <circle cx="50" cy="50" r="46" pathLength="100"
              strokeDasharray={`${percent} 100`} strokeLinecap="round" />
          )}
        </svg>
        <strong>{Math.round(percent)}%</strong>
      </div>
      <div className={styles.summary}>
        <h2 id="shift-title">Прогресс смены</h2>
        <p>{total ? <>Выполнено <b>{completed} из {total}</b> {noun}</> : 'Нет заданий'}</p>
        <progress aria-labelledby="shift-title" value={percent} max={100} />
      </div>
      <dl className={styles.stats}>
        <div>
          <dt><SquareCheck aria-hidden="true" />Выполнено</dt>
          <dd>{completed}</dd>
        </div>
        <div>
          <dt><Layers aria-hidden="true" />Осталось</dt>
          <dd>{remaining}</dd>
        </div>
      </dl>
    </section>
  )
}
