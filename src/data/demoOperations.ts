import type { OperationTask, ShiftState } from '../types/operation'

function task(code: string, name: string, minutes: number): OperationTask {
  return { id: 'task-' + code, code, name, normMs: minutes * 60_000 }
}

export function createDemoShift(): ShiftState {
  return {
    id: 'demo-shift',
    createdAt: Date.now(),
    tasks: [
      // Короткие нормы для проверки превышения в демосмене.
      task('010', 'Подрезка торца', 1),
      task('020', 'Центровка отверстия', 2),
      task('030', 'Черновое точение', 2),
      task('040', 'Чистовое точение', 1),
      task('050', 'Сверление отверстия', 1),
      task('060', 'Расточка отверстия', 2),
      task('070', 'Проточка канавки', 1),
      task('080', 'Нарезание резьбы', 2),
      task('090', 'Фрезерование паза', 2),
      task('100', 'Снятие фасок', 1),
      task('110', 'Шлифование поверхности', 2),
      task('120', 'Контроль размеров', 1),
    ],
    activeOperation: null,
    events: [],
    results: {},
  }
}
