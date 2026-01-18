import { createSignal } from 'solid-js'

type Options<T> = {
  value?: T
  defaultValue: T
  onChange?: (v: T) => void
}

export function usePropsValue<T>(options: Options<T>) {
  const [internalValue, setInternalValue] = createSignal<T>(
    options.value !== undefined ? options.value : options.defaultValue
  )
  const setValue = (v: T | ((prev: T) => T)) => {
    const newValue = typeof v === 'function' ? v(internalValue()) : v
    
    // 更新内部状态，无论是否受控
    setInternalValue(newValue)
    
    // 触发 onChange 回调
    options.onChange?.(newValue)
  }

  return [internalValue, setValue] as const
}