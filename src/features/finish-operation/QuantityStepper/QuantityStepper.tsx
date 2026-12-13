import { isCount } from '../../../utils/finishOperation'
import styles from './QuantityStepper.module.css'

interface Props {
  label: string
  reject?: boolean
  value: number
  onChange: (value: number) => void
}

export function QuantityStepper({ label, reject, value, onChange }: Props) {
  return (
    <div className={reject ? `${styles.stepper} ${styles.reject}` : styles.stepper} role="group" aria-label={label}>
      <div className={styles.total}>
        {label}
        <output aria-label={label}>{value}</output>
      </div>
      {[-1, 1, 10].map(delta => (
        <button key={delta} type="button" disabled={!isCount(value + delta)}
          onClick={() => onChange(value + delta)}>
          {delta < 0 ? '−1' : '+' + delta}
        </button>
      ))}
    </div>
  )
}
