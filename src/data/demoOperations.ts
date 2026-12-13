import type { OperationTask, ShiftState } from '../types/operation'

function task(code: string, name: string, minutes: number): OperationTask {
  return { id: 'task-' + code, code, name, normMs: minutes * 60_000 }
}

export function createDemoShift(): ShiftState {
  return {
    id: 'demo-shift',
    createdAt: Date.now(),
    tasks: [
      task('010', 'Подрезка торца', 8),
      task('020', 'Центровка отверстия', 5),
      task('030', 'Черновое точение', 25),
      task('040', 'Чистовое точение', 15),
      task('050', 'Сверление отверстия', 12),
      task('060', 'Расточка отверстия', 18),
      task('070', 'Проточка канавки', 10),
      task('080', 'Нарезание резьбы', 14),
      task('090', 'Фрезерование паза', 20),
      task('100', 'Снятие фасок', 6),
      task('110', 'Шлифование поверхности', 16),
      task('120', 'Контроль размеров', 7),
    ],
    activeOperation: null,
    events: [],
    results: {},
  }
}
