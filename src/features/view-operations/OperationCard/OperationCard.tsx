import {
  ChevronRight, CircleCheck, Clock3, Cog, Crosshair, Drill, FoldVertical,
  Maximize2, Ruler, ScanLine, Slice, Target, UnfoldHorizontal, Wrench, type LucideIcon,
} from 'lucide-react'
import { formatDuration } from '../../../utils/operationTime'
import type { OperationResult, OperationTask } from '../../../types/operation'
import styles from './OperationCard.module.css'

const icons = Object.freeze<Record<string, LucideIcon>>({
  'Подрезка торца': Slice,
  'Центровка отверстия': Crosshair,
  'Черновое точение': Target,
  'Чистовое точение': Target,
  'Сверление отверстия': Drill,
  'Расточка отверстия': Maximize2,
  'Проточка канавки': FoldVertical,
  'Нарезание резьбы': UnfoldHorizontal,
  'Фрезерование паза': Cog,
  'Снятие фасок': Slice,
  'Шлифование поверхности': ScanLine,
  'Контроль размеров': Ruler,
})

interface Props {
  task: OperationTask
  result?: OperationResult
  onOpen: (taskId: string, button: HTMLButtonElement) => void
}

export function OperationCard({ task, result, onOpen }: Props) {
  const Icon = Object.hasOwn(icons, task.name) ? icons[task.name] : Wrench
  return (
    <button className={styles.card} type="button" onClick={event => onOpen(task.id, event.currentTarget)}>
      <span className={styles.icon}><Icon size={30} strokeWidth={1.75} aria-hidden="true" /></span>
      <span className={styles.code}>{task.code}</span>
      <span>
        <strong>{task.name}</strong>
        <span className={styles.line}>
          <Clock3 size={18} aria-hidden="true" />
          {result && 'workMs' in result
            ? `Рабочее время ${formatDuration(result.workMs)}`
            : `Норма ${task.normMs / 60_000} мин`}
        </span>
        {result && (
          <span className={styles.result}>
            <CircleCheck size={18} aria-hidden="true" />
            Годных {result.goodCount} · Брак {result.rejectCount}
          </span>
        )}
      </span>
      <ChevronRight className={styles.arrow} aria-hidden="true" />
    </button>
  )
}
