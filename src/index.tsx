/* @refresh reload */
import { render } from 'solid-js/web'
import './them.scss'
import App from './App'
import { Calendar } from './components/calendar/calendar'
import dayjs from 'dayjs';


const root = document.getElementById('root')
const defaultSingle = new Date('2022-03-09')

render(() => <Calendar selectionMode='single'
            defaultValue={defaultSingle}
          onChange={val => {
            console.log(dayjs(val).format('YYYY-MM-DD'),'hello wrold')
          }}/>, root!)
