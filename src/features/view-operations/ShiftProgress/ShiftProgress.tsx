import type { selectOperations } from '../../../store/selectors'
import styles from './ShiftProgress.module.css'

type Progress = ReturnType<typeof selectOperations>['progress']

export function ShiftProgress({ total, completed, remaining, percent }: Progress) {
  return (
    <section className={styles.panel} aria-labelledby="shift-title">
      <div className={styles.row}>
        <h2 id="shift-title">Прогресс смены</h2>
        <strong>{Math.round(percent)}%</strong>
      </div>
      <progress aria-labelledby="shift-title" value={percent} max={100} />
      <div className={styles.row}>
        <span>Выполнено <b>{completed}/{total}</b></span>
        <span>Осталось <b>{remaining}</b></span>
      </div>
    </section>
  )
}
