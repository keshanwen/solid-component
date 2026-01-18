/* @refresh reload */
import { render } from 'solid-js/web'
import './them.scss'
import { Calendar } from './components/calendar/calendar'
import dayjs from 'dayjs';
import { createSignal } from 'solid-js'


const root = document.getElementById('root')


function App() { 
  const defaultSingle = new Date('2022-10-01')
const defaultSingle2 = new Date('2026-10-01')

const [ value, setValue ] = createSignal(new Date('2022-10-01'))

const handleButton = (type: number) => {
  if (type === 1) {
    setValue(defaultSingle)
  } else {
    setValue(defaultSingle2)
  }
}

return (
  <>
      <button onclick={() => handleButton(1)}>111</button>
   <button onclick={() => handleButton(2)}>22222</button>
 

  <Calendar selectionMode='single'
           value={value()}
          onChange={val => {
            setValue(val)
            console.log(dayjs(val).format('YYYY-MM-DD'),'hello wrold')
          }}/>
  
  </>
)

}

render(() => <App></App>, root!)
