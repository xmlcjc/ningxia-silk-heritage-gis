import * as echarts from 'echarts/core'
import { BarChart, PieChart } from 'echarts/charts'
import {
  AxisPointerComponent,
  GridComponent,
  LegendComponent,
  TooltipComponent
} from 'echarts/components'
import { LabelLayout } from 'echarts/features'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([
  BarChart,
  PieChart,
  GridComponent,
  LegendComponent,
  TooltipComponent,
  AxisPointerComponent,
  LabelLayout,
  CanvasRenderer
])

export const init = echarts.init
export const getInstanceByDom = echarts.getInstanceByDom
export const graphic = echarts.graphic
