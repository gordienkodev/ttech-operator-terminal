import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import App from './App'
import { AppLayout } from './components/AppLayout/AppLayout'

test('терминал показывает станок и доступное для чтения состояние оператора', () => {
  const html = renderToStaticMarkup(<App />)

  expect(html).toContain('T-TECH')
  expect(html).toMatch(/<h1[^>]*>Терминал оператора<\/h1>/)
  expect(html).toContain('Станок №01')
  expect(html).toMatch(/<button[^>]*aria-haspopup="dialog"[^>]*>.*Оператор не выбран<\/button>/)
  expect(html).toContain('<dialog')
  expect(html).toContain('Выберите оператора')
  expect(html).toContain('Иванов И. И.')
  expect(html).not.toContain('Отмена')
})

test('шапка находится перед основной областью с содержимым страницы', () => {
  const html = renderToStaticMarkup(
    <AppLayout header={<header>Шапка</header>}>
      <p>Содержимое</p>
    </AppLayout>,
  )

  expect(html).toMatch(/<header>Шапка<\/header><main[^>]*><p>Содержимое<\/p><\/main>/)
})
