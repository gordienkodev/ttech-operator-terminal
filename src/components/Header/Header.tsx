import { Factory, UserRound } from 'lucide-react'
import styles from './Header.module.css'

export function Header() {
  return (
    <header className={styles.header}>
      <div className={styles.identity}>
        <span className={styles.brand}>T-TECH</span>
        <h1 className={styles.title}>Терминал оператора</h1>
      </div>
      <span className={styles.machine}>
        <Factory aria-hidden="true" size={22} />
        Станок №01
      </span>
      <button type="button" className={styles.operator} aria-disabled="true">
        <UserRound aria-hidden="true" size={24} />
        Оператор не выбран
      </button>
    </header>
  )
}
