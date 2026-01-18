import { createSignal } from 'solid-js'


function App() {
  const [count, setCount] = createSignal(() => {
    return 24
  })

  function demo() {
    return [
      <div>1</div>,
      <div>2</div>
    ]
  }

  return (
    <>
      hello wrold { count() }

      <div>
        { demo()}

      </div>
    </>
  )
}

export default App
