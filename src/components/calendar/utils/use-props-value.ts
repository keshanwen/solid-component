import { createSignal } from 'solid-js'

// 定义 usePropsValue Hook 的配置选项类型
type Options<T> = {
  // 受控值，如果提供则组件为受控模式
  value?: T
  // 默认值，在非受控模式下使用的初始值
  defaultValue: T
  // 值变化时的回调函数
  onChange?: (v: T) => void
}

/**
 * 用于处理组件受控与非受控模式的自定义 Hook
 * 允许组件既可以接收外部传入的值（受控），也可以管理自身状态（非受控）
 */
export function usePropsValue<T>(options: Options<T>) {
  const { value, defaultValue, onChange } = options

  // 创建信号对 [getter, setter]
  const [state, setState] = createSignal<T>(
    value !== undefined ? value : defaultValue
  )

  // 返回当前状态值和设置状态的函数
  return [
    // getter - 如果提供了受控值则返回受控值，否则返回内部状态
    () => value !== undefined ? value : state(),
    
    // setter - 设置状态的函数
    (v: T | ((prevState: T) => T)) => {
      // 计算新值
      const newValue = typeof v === 'function' ? v(state()) : v
      
      // 如果是受控模式，直接触发 onChange，不更新内部状态
      if (value !== undefined) {
        onChange?.(newValue)
      } else {
        // 如果是非受控模式，更新内部状态并触发 onChange
        setState(newValue)
        onChange?.(newValue)
      }
    }
  ] as const
}