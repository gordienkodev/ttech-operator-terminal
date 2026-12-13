import type { Operator } from '../types/operator'

export const operators: readonly Operator[] = [
  { id: 'op-01', name: 'Иванов И. И.' },
  { id: 'op-02', name: 'Петров А. В.' },
  { id: 'op-03', name: 'Смирнов Д. С.' },
]

export function findOperator(id: unknown) {
  return operators.find((operator) => operator.id === id)
}
