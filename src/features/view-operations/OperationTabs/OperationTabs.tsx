import styles from './OperationTabs.module.css'

const tabs = [
  { id: 'todo', label: 'К выполнению' },
  { id: 'completed', label: 'Выполненные' },
] as const

export type OperationTab = typeof tabs[number]['id']

interface Props {
  current: OperationTab
  todo: number
  completed: number
  onChange: (tab: OperationTab) => void
}

export function OperationTabs({ current, onChange, ...counts }: Props) {
  return (
    <div className={styles.tabs} role="group" aria-label="Задания смены">
      {tabs.map(({ id, label }) => (
        <button key={id} type="button" aria-pressed={current === id} onClick={() => onChange(id)}>
          {label} <span>{counts[id]}</span>
        </button>
      ))}
    </div>
  )
}
