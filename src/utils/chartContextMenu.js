const DRAWING_CLIPBOARD_KEY = 'quantdinger.chart.drawing-clipboard.v1'

export const CHART_CONTEXT_COMMANDS = [
  { id: 'reset-view', group: 'chart', icon: 'reload' },
  { id: 'copy-price', group: 'chart', icon: 'copy' },
  { id: 'copy-drawing', group: 'chart', icon: 'scissor' },
  { id: 'paste-drawing', group: 'chart', icon: 'snippets' },
  { id: 'lock-cursor', group: 'chart', icon: 'pushpin' },
  { id: 'buy-limit', group: 'trade', icon: 'arrow-up' },
  { id: 'sell-limit', group: 'trade', icon: 'arrow-down' },
  { id: 'table-view', group: 'view', icon: 'table' },
  { id: 'object-tree', group: 'view', icon: 'apartment' },
  { id: 'save-template', group: 'view', icon: 'save' },
  { id: 'remove-drawings', group: 'cleanup', icon: 'delete' },
  { id: 'remove-indicators', group: 'cleanup', icon: 'close-circle' }
]

export const createChartContextTarget = (event, container, chart, paneId = 'candle_pane') => {
  if (!event || !container || !chart || typeof chart.convertFromPixel !== 'function') return null
  const bounds = container.getBoundingClientRect()
  const x = event.clientX - bounds.left
  const y = event.clientY - bounds.top
  try {
    const point = chart.convertFromPixel({ x, y }, { paneId })
    const price = Number(point?.value)
    const timestamp = Number(point?.timestamp)
    return {
      x: event.clientX,
      y: event.clientY,
      localX: x,
      localY: y,
      price: Number.isFinite(price) ? price : null,
      timestamp: Number.isFinite(timestamp) ? timestamp : null
    }
  } catch (_) {
    return null
  }
}

export class ChartContextMenuController {
  constructor() {
    this.target = null
  }

  open(target) {
    this.target = target
    return this.target
  }

  close() {
    this.target = null
  }
}

export const writeChartDrawingClipboard = (record) => {
  try {
    if (typeof window === 'undefined' || !record) return false
    window.localStorage.setItem(DRAWING_CLIPBOARD_KEY, JSON.stringify(record))
    return true
  } catch (_) {
    return false
  }
}

export const readChartDrawingClipboard = () => {
  try {
    if (typeof window === 'undefined') return null
    const record = JSON.parse(window.localStorage.getItem(DRAWING_CLIPBOARD_KEY) || 'null')
    return record && record.name && Array.isArray(record.points) ? record : null
  } catch (_) {
    return null
  }
}
