import { useState } from 'react'
import { AppLayout } from './components/AppLayout/AppLayout'
import { Header } from './components/Header/Header'
import { findOperator } from './data/operators'
import { OperatorSelectModal } from './features/select-operator/OperatorSelectModal/OperatorSelectModal'
import { useTerminalStore } from './store/useTerminalStore'
import { OperationsPage } from './pages/OperationsPage/OperationsPage'

export default function App() {
  const [changing, setChanging] = useState(false)
  const operator = useTerminalStore((state) => findOperator(state.selectedOperatorId))
  const locked = useTerminalStore((state) => state.shift.activeOperation !== null)
  const warning = useTerminalStore((state) => state.storageWarning)
  const showPicker = !operator || (changing && !locked)

  return (
    <AppLayout
      header={
        <Header
          operator={operator}
          locked={locked}
          onChangeOperator={() => setChanging(true)}
        />
      }
    >
      {operator && <OperationsPage />}
      {showPicker ? (
        <OperatorSelectModal onDismiss={() => setChanging(false)} />
      ) : warning && <p role="alert">{warning}</p>}
    </AppLayout>
  )
}
