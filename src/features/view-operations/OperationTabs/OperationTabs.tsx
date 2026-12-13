import { CircleCheck, List } from 'lucide-react'
import styles from './OperationTabs.module.css'

const tabs = [
  { id: 'todo', label: 'К выполнению', Icon: List },
  { id: 'completed', label: 'Выполненные', Icon: CircleCheck },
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
      {tabs.map(({ id, label, Icon }) => (
        <button key={id} type="button" aria-pressed={current === id} onClick={() => onChange(id)}>
          <Icon aria-hidden="true" />
          <strong>{label}</strong> <span>{counts[id]}</span>
        </button>
      ))}
    </div>
  )
}
