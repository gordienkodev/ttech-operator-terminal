import { ChevronDown, LockKeyhole, Printer3d, UserRound } from 'lucide-react'
import type { Operator } from '../../types/operator'
import styles from './Header.module.css'

interface HeaderProps {
  operator?: Operator
  locked: boolean
  onChangeOperator: () => void
}

export function Header({ operator, locked, onChangeOperator }: HeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.identity}>
        <span className={styles.brand}>T-TECH</span>
        <h1 className={styles.title}>Терминал оператора</h1>
      </div>
      <span className={styles.machine}>
        <Printer3d aria-hidden="true" size={24} />
        Станок №01
      </span>
      <button
        type="button"
        className={styles.operator}
        aria-haspopup="dialog"
        disabled={locked}
        onClick={onChangeOperator}
      >
        <UserRound aria-hidden="true" size={24} />
        {operator?.name ?? 'Оператор не выбран'}
        {operator && (locked
          ? <LockKeyhole aria-hidden="true" size={20} />
          : <ChevronDown aria-hidden="true" size={22} />)}
      </button>
    </header>
  )
}
