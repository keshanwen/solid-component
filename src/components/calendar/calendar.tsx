import clsx from "clsx";
// 导入 dayjs 日期库
import dayjs from "dayjs";
import type { Dayjs } from "dayjs";
// 导入 isoWeek 插件，用于处理 ISO 8601 标准的周
import isoWeek from "dayjs/plugin/isoWeek";
import { createSignal, For, createEffect  } from "solid-js";
import type { JSX } from 'solid-js'
// 导入消息替换工具
import { replaceMessage } from "./utils/replace-message";
// 导入 usePropsValue 自定义钩子
import { usePropsValue } from "./utils/use-props-value";
// 导入属性合并工具
import { mergeProps } from "./utils/with-default-props";
// 导入左箭头图标组件
import { ArrowLeft } from "./arrow-left";
// 导入双左箭头图标组件
import { ArrowLeftDouble } from "./arrow-left-double";
// 导入日历转换工具函数和类型
import { convertPageToDayjs, convertValueToRange } from "./convert";
import type { DateRange, Page } from "./convert";
import './calendar.scss'

// 扩展 dayjs 功能，启用 isoWeek 插件
dayjs.extend(isoWeek);

// 定义日历组件的 CSS 类名前缀
const classPrefix = "adm-calendar";

// 定义日历组件的引用接口，包含跳转到指定页面和跳转到今天的功能
export type CalendarRef = {
  jumpTo: (page: Page | ((page: Page) => Page)) => void;
  jumpToToday: () => void;
};

// 定义日历组件的属性类型
export type CalendarProps = {
  isArSA?: boolean; // 是否使用阿拉伯语（阿拉伯语是 ISO 8601 语言）
  // 上一个月按钮的自定义节点
  prevMonthButton?: JSX.Element ;
  // 上一年按钮的自定义节点
  prevYearButton?: JSX.Element ;
  // 下一个月按钮的自定义节点
  nextMonthButton?: JSX.Element ;
  // 下一年按钮的自定义节点
  nextYearButton?: JSX.Element ;
  // 页面改变时的回调函数
  onPageChange?: (year: number, month: number) => void;
  // 一周从哪一天开始，默认为 Sunday
  weekStartsOn?: "Monday" | "Sunday";
  // 渲染标签的函数
  renderLabel?: (date: Date) => JSX.Element ;
  // 渲染日期的函数
  renderDate?: (date: Date) => JSX.Element ;
  // 自定义单元格渲染的函数
  cellRender?: (oriNode: JSX.Element, info: { date: Date }) => JSX.Element;
  // 是否允许清除已选择的日期
  allowClear?: boolean;
  // 最大可选日期
  max?: Date;
  // 最小可选日期
  min?: Date;
  // 判断日期是否应该禁用的函数
  shouldDisableDate?: (date: Date) => boolean;
  // 最小页面（年月）
  minPage?: Page;
  // 最大页面（年月）
  maxPage?: Page;
} &
  // 单选模式下的属性
  (| {
        selectionMode?: undefined;
        value?: undefined;
        defaultValue?: undefined;
        onChange?: undefined;
      }
    | {
        selectionMode?: "single";
        value?: Date | null;
        defaultValue?: Date | null;
        onChange?: (val: Date | null) => void;
      }
    | {
        selectionMode?: "range";
        value?: [Date, Date] | null;
        defaultValue?: [Date, Date] | null;
        onChange?: (val: [Date, Date] | null) => void;
      }
  );

// 定义默认属性
const defaultProps = {
  selectionMode:"single",
  weekStartsOn: "Sunday", // 一周从周日开始
  defaultValue: null, // 默认值为空
  allowClear: false, // 允许清除选择
  prevMonthButton: <ArrowLeft />, // 上一月按钮
  prevYearButton: <ArrowLeftDouble />, // 上一年按钮
  nextMonthButton: <ArrowLeft />, // 下一月按钮
  nextYearButton: <ArrowLeftDouble />, // 下一年按钮
};

const defaultCalendarConfig = {
  title: "日期选择",
  confirm: "确认",
  start: "开始",
  end: "结束",
  startAndEnd: "开始/结束",
  today: "今日",
  markItems: ["一", "二", "三", "四", "五", "六", "日"],
  yearAndMonth: "${year}年${month}月",
};

/*
  该日历组件在 https://mobile.ant.design/zh/components/calendar/calendar/ 基础上进行修改。
  前期先始化，后续再完善。接口保持与antd 一致。
*/ 
export const Calendar = function (p: CalendarProps) {
  // 获取当前日期
  const today = dayjs();
  // 合并默认属性和传入的属性
  const props = mergeProps(defaultProps, p);

  // 复制星期标记项目数组
  const markItems = [...defaultCalendarConfig.markItems];
  // 如果一周从周日开始，调整星期顺序
  if (props.weekStartsOn === "Sunday") {
    const item = markItems.pop();
    if (item) markItems.unshift(item);
  }

  // 使用 usePropsValue 管理日期范围状态，支持受控和非受控模式
  const [dateRange, setDateRange] = usePropsValue<DateRange>({
    value:
      props.value === undefined
        ? undefined
        : convertValueToRange(props.selectionMode, props.value),
    defaultValue: convertValueToRange(props.selectionMode, props.defaultValue),
    onChange: (v) => {
      if (props.selectionMode === "single") {
        // 单选模式下触发 onChange
        props.onChange?.(v ? v[0] : null);
      } 
    },
  });

  createEffect( () => {
    /*
      注意 solid 与 react 渲染的区别。所以人为收集依赖，当依赖变化执行逻辑
    */ 
    setDateRange([p.value,p.value])
    setCurrent(dayjs(dateRange() ? dateRange()![0] : today).date(1))
  })

  // 管理当前显示的月份，初始化为日期范围的第一个日期或今天
  const [current, setCurrent] = createSignal<Dayjs>(dayjs(dateRange() ? dateRange()![0] : today).date(1));
  // 处理页面切换的方法（上一月/下一月/上一年/下一年）
  const handlePageChange = (
    action: "subtract" | "add", // 操作类型：减或加
    num: number, // 数量
    type: "month" | "year", // 类型：月份或年份
  ) => {
    // 计算下一个月份或年份
    const nxtCurrent = current()[action](num, type);

    // 检查是否超出最小页面限制
    if (action === "subtract" && props.minPage) {
      const minPage = convertPageToDayjs(props.minPage);
      if (nxtCurrent.isBefore(minPage, type)) {
        return;
      }
    }

    // 检查是否超出最大页面限制
    if (action === "add" && props.maxPage) {
      const maxPage = convertPageToDayjs(props.maxPage);
      if (nxtCurrent.isAfter(maxPage, type)) {
        return;
      }
    }

    // 设置新的当前页面
    setCurrent(nxtCurrent);
  };

  // 构建日历头部（导航栏）
  const header = (
    <div class={`${classPrefix}-header`}>
      {/* 上一年按钮 */}
      {props.prevYearButton !== null && (
        <a
          class={`${classPrefix}-arrow-button ${classPrefix}-arrow-button-year`}
          onClick={() => {
            handlePageChange("subtract", 1, "year");
          }}
        >
          {props.prevYearButton}
        </a>
      )}
      {/* 上一月按钮 */}
      {props.prevMonthButton !== null && (
        <a
          class={`${classPrefix}-arrow-button ${classPrefix}-arrow-button-month`}
          onClick={() => {
            handlePageChange("subtract", 1, "month");
          }}
        >
          {props.prevMonthButton}
        </a>
      )}
      {/* 显示当前年月 */}
      <div class={`${classPrefix}-title`}>
        {replaceMessage(defaultCalendarConfig.yearAndMonth, {
          year: current()!.year().toString(),
          month: (current().month() + 1).toString(),
        })}
      </div>
      {/* 下一月按钮 */}
      {props.nextMonthButton !== null && (
        <a
          class={clsx(
            `${classPrefix}-arrow-button`,
            `${classPrefix}-arrow-button-right`,
            `${classPrefix}-arrow-button-right-month`,
          )}
          onClick={() => {
            handlePageChange("add", 1, "month");
          }}
        >
          {props.nextMonthButton}
        </a>
      )}
      {/* 下一年按钮 */}
      {props.nextYearButton !== null && (
        <a
          class={clsx(
            `${classPrefix}-arrow-button`,
            `${classPrefix}-arrow-button-right`,
            `${classPrefix}-arrow-button-right-year`,
          )}
          onClick={() => {
            handlePageChange("add", 1, "year");
          }}
        >
          {props.nextYearButton}
        </a>
      )}
    </div>
  );

  // 渲染日历单元格的函数
  function renderCells() {
    // 存储所有单元格
    const cells: JSX.Element[] = [];
    // 初始化迭代器为本月第一天所在的周的开始日期
    let iterator = current().subtract(current().isoWeekday(), "day");
    // 如果一周从周一开始，调整日期
    if (props.weekStartsOn === "Monday") {
      iterator = iterator.add(1, "day");
    }

    // 循环创建 6*7=42 个单元格（最多6行，每行7天）
    while (cells.length < 6 * 7) {
      const d = iterator;
      let isSelect = false; // 是否被选中
      let isBegin = false; // 是否是范围选择的开始
      let isEnd = false; // 是否是范围选择的结束
      let isSelectRowBegin = false; // 是否是选中行的开始
      let isSelectRowEnd = false; // 是否是选中行的结束

      // 如果存在日期范围，则判断当前日期是否在范围内
      if (dateRange()) {
        const [begin, end] = dateRange()!;
        isBegin = d.isSame(begin, "day");
        isEnd = d.isSame(end, "day");
        isSelect =
          isBegin ||
          isEnd ||
          (d.isAfter(begin, "day") && d.isBefore(end, "day"));
        if (isSelect) {
          isSelectRowBegin =
            (cells.length % 7 === 0 || d.isSame(d.startOf("month"), "day")) &&
            !isBegin;
          isSelectRowEnd =
            (cells.length % 7 === 6 || d.isSame(d.endOf("month"), "day")) &&
            !isEnd;
        }
      }

      // 判断是否是当前月份
      const inThisMonth = d.month() === current().month();

      // 创建原始单元格
      const originalCell = (
        <div
          class={clsx(
            `${classPrefix}-cell`,
            !inThisMonth && `${classPrefix}-cell-disabled`,
            inThisMonth && {
              [`${classPrefix}-cell-today`]: d.isSame(today, "day"),
              [`${classPrefix}-cell-selected`]: isSelect,
              [`${classPrefix}-cell-selected-begin`]: isBegin,
              [`${classPrefix}-cell-selected-end`]: isEnd,
              [`${classPrefix}-cell-selected-row-begin`]: isSelectRowBegin,
              [`${classPrefix}-cell-selected-row-end`]: isSelectRowEnd,
            },
          )}
          onClick={() => {
            // 获取点击的日期
            const date = d.toDate();

            // 如果点击的不是本月的日期，跳转到对应月份
            if (!inThisMonth) {
              setCurrent(d.clone().date(1));
            }

            // 判断是否应该清除已选日期
            function shouldClear() {
              if (!props.allowClear) return false;
              if (!(dateRange())) return false;
              const [begin, end] = dateRange()!;
              return d.isSame(begin, "date") && d.isSame(end, "day");
            }

            // 处理单选模式
            if (props.selectionMode === "single") {
              if (props.allowClear && shouldClear()) {
                setDateRange(null);
                return;
              }
              setDateRange([date, date]);
            }
          }}
        >
          {/* 显示日期顶部内容（通常是日期数字） */}
          <div class={`${classPrefix}-cell-top`}>
            {props.renderDate ? props.renderDate(d.toDate()) : d.date()}
          </div>
          {/* 显示日期底部内容（通常是星期几） */}
          <div class={`${classPrefix}-cell-bottom`}>
            {props.renderLabel?.(d.toDate())}
          </div>
        </div>
      );
      // 添加单元格到数组
      cells.push(originalCell);
      // 移动到下一天
      iterator = iterator.add(1, "day");
    }

    function reverseGroups(arr:JSX.Element[], groupSize = 7) {
        const result = [];
        
        for (let i = 0; i < arr.length; i += groupSize) {
          // 取出每组的元素
          const group = arr.slice(i, i + groupSize);
          // 反转这一组
          result.push(...group.reverse());
        }
        
        return result;
      }
          
    if (props.isArSA) { // 如果是阿拉伯语，则将星期标记顺序反转
      return reverseGroups(cells);
    } else {
      return cells;
    }
   
  }

  // 构建日历主体部分
  const body = <div class={`${classPrefix}-cells`}>{renderCells()}</div>;

  // 构建星期标记部分
  const mark = (
    <div class={`${classPrefix}-mark`}>
      <For each={markItems}>
        {(item, index) =>
          // 每个元素的渲染逻辑
          <div class={`${classPrefix}-mark-cell`}>
            {item}
          </div>
        }
      </For>
    </div>
  );
  return (
    <div class={classPrefix}>
      {header}
      {mark}
      {body}
    </div>
  );
};
