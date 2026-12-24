import { getDrawingToolDefinition, serializeDrawingOverlay } from './chartDrawingSystem.js'

const lineFigure = (start, end, color = '#5b8cff', dashedValue) => ({
  type: 'line',
  attrs: { coordinates: [start, end] },
  styles: { style: 'stroke', color, size: 1.5, ...(dashedValue ? { dashedValue } : {}) }
})

const labelFigure = (x, y, text, color = '#5b8cff') => ({
  type: 'text',
  attrs: { x, y, text: String(text), align: 'left', baseline: 'bottom' },
  styles: { color, size: 10, backgroundColor: 'transparent' }
})

const shiftLine = (a, b, offsetY, bounding) => {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const endX = bounding?.width || b.x
  const startX = Math.max(0, Math.min(a.x, b.x))
  const xSpan = Math.max(1, Math.abs(dx))
  const slope = dy / xSpan
  const yAt = (x) => (dx >= 0 ? a.y + slope * (x - a.x) : a.y - slope * (x - a.x)) + offsetY
  return [{ x: startX, y: yAt(startX) }, { x: endX, y: yAt(endX) }]
}

/** Registers drawing geometries that are not supplied by KLineCharts. */
export const registerKlineDrawingOverlays = (registerOverlay, getChart) => {
  const register = (name, totalStep, createPointFigures, extra = {}) => registerOverlay({
    name,
    totalStep,
    lock: false,
    needDefaultPointFigure: true,
    needDefaultXAxisFigure: true,
    needDefaultYAxisFigure: true,
    createPointFigures,
    ...extra
  })

  register('qdInfoLine', 3, ({ coordinates, overlay }) => {
    if (!coordinates[0] || !coordinates[1]) return []
    const start = overlay.points?.[0]
    const end = overlay.points?.[1]
    const delta = Number(end?.value) - Number(start?.value)
    const percent = Number(start?.value) ? delta / Number(start.value) * 100 : 0
    return [
      lineFigure(coordinates[0], coordinates[1]),
      labelFigure((coordinates[0].x + coordinates[1].x) / 2, (coordinates[0].y + coordinates[1].y) / 2 - 6, `${delta >= 0 ? '+' : ''}${delta.toPrecision(4)} (${percent.toFixed(2)}%)`)
    ]
  })

  register('qdExtendedLine', 3, ({ coordinates, bounding }) => {
    if (!coordinates[0] || !coordinates[1]) return []
    const [a, b] = coordinates
    if (Math.abs(b.x - a.x) < 1) return [lineFigure({ x: a.x, y: 0 }, { x: a.x, y: bounding.height })]
    const slope = (b.y - a.y) / (b.x - a.x)
    return [lineFigure({ x: 0, y: a.y - slope * a.x }, { x: bounding.width, y: a.y + slope * (bounding.width - a.x) })]
  })

  register('qdTrendAngle', 3, ({ coordinates }) => {
    if (!coordinates[0] || !coordinates[1]) return []
    const [a, b] = coordinates
    const degrees = Math.atan2(a.y - b.y, b.x - a.x) * 180 / Math.PI
    return [lineFigure(a, b), lineFigure(a, { x: b.x, y: a.y }, '#94a3b8', [3, 3]), labelFigure((a.x + b.x) / 2, (a.y + b.y) / 2 - 8, `${Math.abs(degrees).toFixed(1)}°`)]
  })

  register('qdParallelChannel', 4, ({ coordinates, bounding }) => {
    if (!coordinates[0] || !coordinates[1] || !coordinates[2]) return []
    const [a, b, c] = coordinates
    const baseYAtC = a.y + ((b.y - a.y) / ((b.x - a.x) || 1)) * (c.x - a.x)
    const offset = c.y - baseYAtC
    const [start, end] = shiftLine(a, b, offset, bounding)
    return [lineFigure(a, b), lineFigure(start, end), lineFigure(c, { x: c.x, y: baseYAtC }, '#94a3b8', [3, 3])]
  })

  register('qdDisjointChannel', 4, ({ coordinates }) => {
    if (!coordinates[0] || !coordinates[1] || !coordinates[2]) return []
    return [lineFigure(coordinates[0], coordinates[1]), lineFigure(coordinates[1], coordinates[2]), lineFigure(coordinates[0], coordinates[2], '#94a3b8', [3, 3])]
  })

  register('qdPitchfork', 4, ({ coordinates, bounding }) => {
    if (!coordinates[0] || !coordinates[1] || !coordinates[2]) return []
    const [pivot, left, right] = coordinates
    const mid = { x: (left.x + right.x) / 2, y: (left.y + right.y) / 2 }
    const slope = (mid.y - pivot.y) / ((mid.x - pivot.x) || 1)
    const farX = bounding.width
    const medianEnd = { x: farX, y: pivot.y + slope * (farX - pivot.x) }
    const leftEnd = { x: farX, y: left.y + slope * (farX - left.x) }
    const rightEnd = { x: farX, y: right.y + slope * (farX - right.x) }
    return [lineFigure(pivot, medianEnd), lineFigure(left, leftEnd), lineFigure(right, rightEnd)]
  })

  register('qdFibonacciExtension', 4, ({ coordinates }) => {
    if (!coordinates[0] || !coordinates[1] || !coordinates[2]) return []
    const [a, b, c] = coordinates
    const ratios = [0, 0.618, 1, 1.272, 1.618, 2.618]
    const delta = b.y - a.y
    return ratios.flatMap(ratio => {
      const y = c.y - delta * ratio
      return [lineFigure({ x: c.x, y }, { x: c.x + 110, y }, ratio === 1 ? '#5b8cff' : '#94a3b8', [4, 3]), labelFigure(c.x + 114, y, ratio.toFixed(3))]
    })
  })

  register('qdFibonacciChannel', 4, ({ coordinates, bounding }) => {
    if (!coordinates[0] || !coordinates[1] || !coordinates[2]) return []
    const [a, b, c] = coordinates
    const baseAtC = a.y + ((b.y - a.y) / ((b.x - a.x) || 1)) * (c.x - a.x)
    const offset = c.y - baseAtC
    const ratios = [0, 0.382, 0.5, 0.618, 1, 1.618, 2.618]
    return ratios.flatMap(ratio => {
      const points = shiftLine(a, b, offset * ratio, bounding)
      return [lineFigure(points[0], points[1], ratio === 0 ? '#5b8cff' : '#94a3b8', ratio ? [4, 3] : undefined), labelFigure(points[1].x - 40, points[1].y, ratio.toFixed(3))]
    })
  })

  register('qdFibonacciTimeZone', 3, ({ coordinates, bounding }) => {
    if (!coordinates[0] || !coordinates[1]) return []
    const [a, b] = coordinates
    const step = Math.max(1, Math.abs(b.x - a.x))
    const ratios = [0, 1, 2, 3, 5, 8, 13]
    return ratios.flatMap((value, index) => {
      const x = a.x + step * value
      if (x > bounding.width) return []
      return [lineFigure({ x, y: 0 }, { x, y: bounding.height }, index < 2 ? '#5b8cff' : '#94a3b8', index < 2 ? undefined : [4, 3]), labelFigure(x + 3, 14, String(value))]
    })
  })

  register('qdGannFan', 3, ({ coordinates, bounding }) => {
    if (!coordinates[0] || !coordinates[1]) return []
    const [origin, measure] = coordinates
    const dx = Math.max(1, Math.abs(measure.x - origin.x))
    const dy = Math.abs(measure.y - origin.y) || dx
    const direction = measure.y <= origin.y ? -1 : 1
    return [0.125, 0.25, 1 / 3, 0.5, 1, 2, 3, 4, 8].map(ratio => {
      const slope = direction * ratio * dy / dx
      return lineFigure(origin, { x: bounding.width, y: origin.y + slope * (bounding.width - origin.x) }, ratio === 1 ? '#5b8cff' : '#94a3b8', ratio === 1 ? undefined : [4, 3])
    })
  })

  const makeGridFigures = (coordinates, bounding, square = false) => {
    if (!coordinates[0] || !coordinates[1]) return []
    const [a, b] = coordinates
    const x = Math.min(a.x, b.x)
    const y = Math.min(a.y, b.y)
    const width = square ? Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)) : Math.abs(b.x - a.x)
    const height = square ? width : Math.abs(b.y - a.y)
    const right = Math.min(bounding.width, x + width)
    const bottom = Math.min(bounding.height, y + height)
    const figures = [
      { type: 'rect', attrs: { x, y, width: right - x, height: bottom - y }, styles: { style: 'stroke', color: '#5b8cff', borderColor: '#5b8cff', borderSize: 1 } },
      lineFigure({ x, y }, { x: right, y: bottom }, '#94a3b8', [4, 3])
    ]
    ;[0.25, 0.5, 0.75].forEach(ratio => {
      const gridX = x + (right - x) * ratio
      const gridY = y + (bottom - y) * ratio
      figures.push(lineFigure({ x: gridX, y }, { x: gridX, y: bottom }, '#94a3b8', [3, 4]))
      figures.push(lineFigure({ x, y: gridY }, { x: right, y: gridY }, '#94a3b8', [3, 4]))
    })
    return figures
  }
  register('qdGannBox', 3, ({ coordinates, bounding }) => makeGridFigures(coordinates, bounding))
  register('qdGannSquare', 3, ({ coordinates, bounding }) => makeGridFigures(coordinates, bounding, true))

  register('qdRotatedRectangle', 4, ({ coordinates }) => {
    if (!coordinates[0] || !coordinates[1] || !coordinates[2]) return []
    const [a, b, c] = coordinates
    const dx = b.x - a.x
    const dy = b.y - a.y
    const length = Math.hypot(dx, dy) || 1
    const projection = ((c.x - a.x) * dx + (c.y - a.y) * dy) / length
    const offset = { x: c.x - (a.x + projection * dx / length), y: c.y - (a.y + projection * dy / length) }
    const points = [a, b, { x: b.x + offset.x, y: b.y + offset.y }, { x: a.x + offset.x, y: a.y + offset.y }, a]
    return [{ type: 'line', attrs: { coordinates: points }, styles: { style: 'stroke', color: '#5b8cff', size: 1.5 } }]
  })

  register('qdFibonacciCircles', 3, ({ coordinates }) => {
    if (!coordinates[0] || !coordinates[1]) return []
    const [a, b] = coordinates
    const baseRadius = Math.hypot(b.x - a.x, b.y - a.y)
    return [0.382, 0.5, 0.618, 1, 1.618, 2.618].map(ratio => ({
      type: 'circle',
      attrs: { x: a.x, y: a.y, r: Math.max(1, baseRadius * ratio) },
      styles: { style: 'stroke', color: ratio === 1 ? '#5b8cff' : '#94a3b8', size: 1, dashedValue: ratio === 1 ? undefined : [4, 3] }
    }))
  })
  register('qdFibonacciSpiral', 3, ({ coordinates }) => {
    if (!coordinates[0] || !coordinates[1]) return []
    const [center, edge] = coordinates
    const baseRadius = Math.max(1, Math.hypot(edge.x - center.x, edge.y - center.y))
    const rotation = Math.atan2(edge.y - center.y, edge.x - center.x)
    const points = Array.from({ length: 160 }, (_, index) => {
      const t = index / 159 * Math.PI * 4
      const radius = baseRadius * Math.exp(t * Math.log(1.618) / (Math.PI / 2))
      const angle = rotation + t
      return { x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius }
    })
    return [{ type: 'line', attrs: { coordinates: points }, styles: { style: 'stroke', color: '#5b8cff', size: 1.5 } }]
  })
  register('qdFibonacciArcs', 3, ({ coordinates }) => {
    if (!coordinates[0] || !coordinates[1]) return []
    const [a, b] = coordinates
    const baseRadius = Math.hypot(b.x - a.x, b.y - a.y)
    const startAngle = Math.atan2(b.y - a.y, b.x - a.x)
    return [0.382, 0.5, 0.618, 1, 1.618, 2.618].map(ratio => {
      const radius = baseRadius * ratio
      const points = Array.from({ length: 49 }, (_, index) => {
        const angle = startAngle + Math.PI * index / 48
        return { x: a.x + Math.cos(angle) * radius, y: a.y + Math.sin(angle) * radius }
      })
      return { type: 'line', attrs: { coordinates: points }, styles: { style: 'stroke', color: ratio === 1 ? '#5b8cff' : '#94a3b8', size: 1 } }
    })
  })

  const patternFigures = (coordinates, overlay, fallbackLabels) => {
    const figures = []
    const labels = overlay.extendData?.pointLabels || fallbackLabels
    for (let index = 0; index < coordinates.length; index += 1) {
      if (index < coordinates.length - 1) figures.push(lineFigure(coordinates[index], coordinates[index + 1]))
      figures.push({ type: 'circle', attrs: { x: coordinates[index].x, y: coordinates[index].y, r: 3 }, styles: { style: 'fill', color: '#5b8cff' } })
      if (labels?.[index]) figures.push(labelFigure(coordinates[index].x + 5, coordinates[index].y - 5, labels[index]))
    }
    return figures
  }
  register('qdPatternABCD', 5, ({ coordinates, overlay }) => patternFigures(coordinates, overlay, ['A', 'B', 'C', 'D']))
  register('qdPatternTriangle', 4, ({ coordinates, overlay }) => coordinates.length < 3 ? [] : [...patternFigures(coordinates.slice(0, 3), overlay, ['A', 'B', 'C']), lineFigure(coordinates[2], coordinates[0])])
  register('qdPatternFive', 6, ({ coordinates, overlay }) => patternFigures(coordinates, overlay, ['1', '2', '3', '4', '5']))
  register('qdElliottImpulse', 7, ({ coordinates, overlay }) => patternFigures(coordinates, overlay, ['0', '1', '2', '3', '4', '5']))
  register('qdElliottCorrection', 4, ({ coordinates, overlay }) => patternFigures(coordinates, overlay, ['A', 'B', 'C']))
  register('qdElliottTriangle', 6, ({ coordinates, overlay }) => patternFigures(coordinates, overlay, ['A', 'B', 'C', 'D', 'E']))
  register('qdElliottDoubleCombo', 4, ({ coordinates, overlay }) => patternFigures(coordinates, overlay, ['W', 'X', 'Y']))
  register('qdElliottTripleCombo', 6, ({ coordinates, overlay }) => patternFigures(coordinates, overlay, ['W', 'X', 'Y', 'X', 'Z']))

  register('qdDateRange', 3, ({ coordinates, overlay, bounding }) => {
    if (!coordinates[0] || !coordinates[1]) return []
    const days = Math.abs(Number(overlay.points?.[1]?.timestamp) - Number(overlay.points?.[0]?.timestamp)) / 86400000
    return [
      lineFigure({ x: coordinates[0].x, y: 0 }, { x: coordinates[0].x, y: bounding.height }, '#5b8cff', [4, 3]),
      lineFigure({ x: coordinates[1].x, y: 0 }, { x: coordinates[1].x, y: bounding.height }, '#5b8cff', [4, 3]),
      labelFigure(Math.min(coordinates[0].x, coordinates[1].x) + 4, coordinates[0].y, `${days.toFixed(1)} days`)
    ]
  })
  register('qdPriceRange', 3, ({ coordinates, overlay, bounding }) => {
    if (!coordinates[0] || !coordinates[1]) return []
    const delta = Number(overlay.points?.[1]?.value) - Number(overlay.points?.[0]?.value)
    return [
      lineFigure({ x: 0, y: coordinates[0].y }, { x: bounding.width, y: coordinates[0].y }, '#5b8cff', [4, 3]),
      lineFigure({ x: 0, y: coordinates[1].y }, { x: bounding.width, y: coordinates[1].y }, '#5b8cff', [4, 3]),
      labelFigure(Math.min(coordinates[0].x, coordinates[1].x) + 8, (coordinates[0].y + coordinates[1].y) / 2, `${delta >= 0 ? '+' : ''}${delta.toPrecision(4)}`)
    ]
  })
  register('qdProjection', 4, ({ coordinates }) => {
    if (!coordinates[0] || !coordinates[1] || !coordinates[2]) return []
    const [a, b, anchor] = coordinates
    const projected = { x: anchor.x + b.x - a.x, y: anchor.y + b.y - a.y }
    return [lineFigure(a, b), lineFigure(anchor, projected), lineFigure(b, anchor, '#94a3b8', [4, 3])]
  })

  register('qdSineLine', 3, ({ coordinates }) => {
    if (!coordinates[0] || !coordinates[1]) return []
    const [start, end] = coordinates
    const width = end.x - start.x
    const amplitude = Math.max(10, Math.abs(end.y - start.y))
    const points = Array.from({ length: 65 }, (_, index) => ({
      x: start.x + width * index / 64,
      y: start.y + Math.sin(index / 64 * Math.PI * 4) * amplitude
    }))
    return [{ type: 'line', attrs: { coordinates: points }, styles: { style: 'stroke', color: '#5b8cff', size: 1.5 } }]
  })

  register('qdPositionForecast', 4, ({ coordinates, overlay }) => {
    if (!coordinates[0] || !coordinates[1] || !coordinates[2]) return []
    const [entry, stop, target] = coordinates
    const left = Math.min(entry.x, target.x)
    const width = Math.max(4, Math.abs(target.x - entry.x))
    const riskTop = Math.min(entry.y, stop.y)
    const riskBottom = Math.max(entry.y, stop.y)
    const rewardTop = Math.min(entry.y, target.y)
    const rewardBottom = Math.max(entry.y, target.y)
    const risk = Math.abs(Number(overlay.points?.[0]?.value) - Number(overlay.points?.[1]?.value))
    const reward = Math.abs(Number(overlay.points?.[2]?.value) - Number(overlay.points?.[0]?.value))
    const ratio = risk > 0 ? (reward / risk).toFixed(2) : '—'
    return [
      { type: 'rect', attrs: { x: left, y: riskTop, width, height: Math.max(2, riskBottom - riskTop) }, styles: { style: 'stroke_fill', color: 'rgba(242, 54, 69, 0.12)', borderColor: '#f23645', borderSize: 1 } },
      { type: 'rect', attrs: { x: left, y: rewardTop, width, height: Math.max(2, rewardBottom - rewardTop) }, styles: { style: 'stroke_fill', color: 'rgba(8, 153, 129, 0.14)', borderColor: '#089981', borderSize: 1 } },
      labelFigure(left + width + 5, target.y, `R/R ${ratio}`, '#089981')
    ]
  })

  register('qdPositionTool', 3, ({ coordinates, overlay }) => {
    if (!coordinates[0] || !coordinates[1] || !overlay.points?.[0] || !overlay.points?.[1]) return []
    const entry = coordinates[0]
    const stopHandle = coordinates[1]
    const entryPrice = Number(overlay.points[0].value)
    const handlePrice = Number(overlay.points[1].value)
    if (!Number.isFinite(entryPrice) || !Number.isFinite(handlePrice)) return []
    const side = overlay.extendData?.side === 'short' ? 'short' : 'long'
    const riskPrice = Math.max(Math.abs(entryPrice - handlePrice), Math.abs(entryPrice) * 0.0001, 1e-8)
    const riskPixels = Math.max(Math.abs(stopHandle.y - entry.y), 24)
    const riskSign = side === 'long' ? 1 : -1
    const rewardRisk = 1.5
    const finalized = overlay.points.length >= 4
    const stopPrice = finalized ? Number(overlay.points[1].value) : entryPrice - riskSign * riskPrice
    const targetPrice = Number.isFinite(Number(overlay.points[3]?.value))
      ? Number(overlay.points[3].value)
      : entryPrice + riskSign * riskPrice * rewardRisk
    const stopY = finalized ? coordinates[1].y : entry.y + riskSign * riskPixels
    const targetY = finalized && coordinates[3] ? coordinates[3].y : entry.y - riskSign * riskPixels * rewardRisk
    const widthHandle = coordinates[2] || stopHandle
    const left = Math.min(entry.x, widthHandle.x)
    const width = Math.max(28, Math.abs(widthHandle.x - entry.x))
    const profitTop = Math.min(entry.y, targetY)
    const profitBottom = Math.max(entry.y, targetY)
    const long = side === 'long'
    const stopColor = '#f23645'
    const profitColor = '#089981'
    const actualStopY = stopY
    const actualRiskReward = riskPrice > 0 ? Math.abs(targetPrice - entryPrice) / riskPrice : rewardRisk
    const figures = [
      { type: 'rect', attrs: { x: left, y: Math.min(entry.y, actualStopY), width, height: Math.max(2, Math.abs(actualStopY - entry.y)) }, styles: { style: 'stroke_fill', color: 'rgba(242, 54, 69, 0.16)', borderColor: stopColor, borderSize: 1 } },
      { type: 'rect', attrs: { x: left, y: profitTop, width, height: Math.max(2, profitBottom - profitTop) }, styles: { style: 'stroke_fill', color: 'rgba(8, 153, 129, 0.16)', borderColor: profitColor, borderSize: 1 } },
      lineFigure({ x: left, y: entry.y }, { x: left + width, y: entry.y }, '#5b8cff'),
      lineFigure({ x: left, y: actualStopY }, { x: left + width, y: actualStopY }, stopColor),
      lineFigure({ x: left, y: targetY }, { x: left + width, y: targetY }, profitColor),
      labelFigure(left + width + 6, entry.y, `Entry ${entryPrice.toPrecision(6)}`, '#5b8cff'),
      labelFigure(left + width + 6, actualStopY, `Stop ${stopPrice.toPrecision(6)}`, stopColor),
      labelFigure(left + width + 6, targetY, `Target ${targetPrice.toPrecision(6)} · R/R ${actualRiskReward.toFixed(2)}`, profitColor),
      labelFigure(left + 5, long ? Math.max(entry.y, actualStopY) - 5 : Math.min(entry.y, actualStopY) + 13, 'SL', stopColor),
      labelFigure(left + 5, long ? profitTop + 13 : profitBottom - 5, 'TP', profitColor)
    ]
    return figures
  }, {
    performEventPressedMove: function ({ points, performPointIndex, performPoint }) {
      if (!Array.isArray(points) || points.length < 4 || !performPoint) return
      const entry = points[0]
      const side = this.extendData?.side === 'short' ? 'short' : 'long'
      const chart = typeof getChart === 'function' ? getChart() : null
      const rows = chart && typeof chart.getDataList === 'function' ? chart.getDataList() : []
      const pointAtIndex = index => {
        const row = rows[Math.max(0, Math.min(rows.length - 1, Math.round(index)))]
        return row ? { timestamp: row.timestamp, dataIndex: Math.max(0, Math.min(rows.length - 1, Math.round(index))) } : null
      }
      if (performPointIndex === 0) {
        const previousEntry = this._prevPressedPoints?.[0]
        if (!previousEntry) return
        const priceDelta = Number(entry.value) - Number(previousEntry.value)
        const indexDelta = Number.isFinite(Number(entry.dataIndex)) && Number.isFinite(Number(previousEntry.dataIndex))
          ? Number(entry.dataIndex) - Number(previousEntry.dataIndex)
          : 0
        ;[1, 3].forEach(index => {
          points[index].value = Number(this._prevPressedPoints[index].value) + priceDelta
          points[index].timestamp = entry.timestamp
          points[index].dataIndex = entry.dataIndex
        })
        const widthIndex = Number(this._prevPressedPoints[2].dataIndex) + indexDelta
        const widthPosition = pointAtIndex(widthIndex)
        if (widthPosition) Object.assign(points[2], widthPosition)
        points[2].value = Number(entry.value)
      } else if (performPointIndex === 1) {
        points[1].timestamp = entry.timestamp
        points[1].dataIndex = entry.dataIndex
        const risk = Math.abs(Number(entry.value) - Number(performPoint.value))
        points[3].value = Number(entry.value) + (side === 'long' ? 1 : -1) * risk * 1.5
        points[3].timestamp = entry.timestamp
        points[3].dataIndex = entry.dataIndex
      } else if (performPointIndex === 2) {
        points[2].value = Number(entry.value)
      } else if (performPointIndex === 3) {
        points[3].timestamp = entry.timestamp
        points[3].dataIndex = entry.dataIndex
      }
    }
  })

  const resolveDataIndex = (point, data) => {
    const index = Number(point?.dataIndex)
    if (Number.isFinite(index)) return Math.max(0, Math.min(data.length - 1, Math.round(index)))
    const timestamp = Number(point?.timestamp)
    return data.findIndex(row => Number(row.timestamp) === timestamp)
  }

  const profileFigures = (coordinates, overlay, data, chart, anchored) => {
    if (!coordinates[0] || !Array.isArray(data) || !data.length || typeof chart?.convertToPixel !== 'function') return []
    const first = resolveDataIndex(overlay.points?.[0], data)
    const last = anchored ? data.length - 1 : resolveDataIndex(overlay.points?.[1], data)
    if (first < 0 || last < 0) return []
    const rows = data.slice(Math.min(first, last), Math.max(first, last) + 1)
      .filter(row => Number(row.high) >= Number(row.low) && Number(row.volume) > 0)
    if (!rows.length) return []
    const low = Math.min(...rows.map(row => Number(row.low)))
    const high = Math.max(...rows.map(row => Number(row.high)))
    const binCount = 24
    const span = high - low || Math.max(Math.abs(high) * 0.0001, 0.000001)
    const bins = Array.from({ length: binCount }, () => ({ total: 0, up: 0, down: 0 }))
    rows.forEach(row => {
      const rowLow = Number(row.low)
      const rowHigh = Number(row.high)
      const range = rowHigh - rowLow
      bins.forEach((bin, index) => {
        const binLow = low + span * index / binCount
        const binHigh = low + span * (index + 1) / binCount
        const overlap = range > 0 ? Math.max(0, Math.min(rowHigh, binHigh) - Math.max(rowLow, binLow)) / range : (Number(row.close) >= binLow && Number(row.close) <= binHigh ? 1 : 0)
        const volume = Number(row.volume) * overlap
        bin.total += volume
        if (Number(row.close) >= Number(row.open)) bin.up += volume
        else bin.down += volume
      })
    })
    const maxVolume = Math.max(...bins.map(bin => bin.total)) || 1
    const anchorTimestamp = Number(overlay.points?.[0]?.timestamp)
    const anchorX = coordinates[0].x
    const palette = overlay.extendData?.drawingTool === 'anchoredVolumeProfile'
      ? ['rgba(41, 98, 255, 0.55)', 'rgba(41, 98, 255, 0.22)']
      : ['rgba(8, 153, 129, 0.58)', 'rgba(242, 54, 69, 0.4)']
    const figures = []
    bins.forEach((bin, index) => {
      if (!bin.total) return
      const price = low + span * (index + 0.5) / binCount
      const prices = [low + span * index / binCount, low + span * (index + 1) / binCount]
      const pixelPair = chart.convertToPixel(prices.map(value => ({ timestamp: anchorTimestamp, value })), { paneId: overlay.paneId })
      const px = chart.convertToPixel([{ timestamp: anchorTimestamp, value: price }], { paneId: overlay.paneId })?.[0]
      if (!px) return
      const height = Math.max(2, Math.abs((pixelPair?.[1]?.y || px.y) - (pixelPair?.[0]?.y || px.y)))
      const totalWidth = Math.max(2, bin.total / maxVolume * 120)
      const upWidth = totalWidth * bin.up / bin.total
      figures.push({ type: 'rect', attrs: { x: anchorX, y: px.y - height / 2, width: upWidth, height }, styles: { style: 'stroke_fill', color: palette[0], borderColor: palette[0], borderSize: 0.5 } })
      if (totalWidth - upWidth > 0.5) figures.push({ type: 'rect', attrs: { x: anchorX + upWidth, y: px.y - height / 2, width: totalWidth - upWidth, height }, styles: { style: 'stroke_fill', color: palette[1], borderColor: palette[1], borderSize: 0.5 } })
    })
    const endRow = rows[rows.length - 1]
    const totalVolume = bins.reduce((sum, bin) => sum + bin.total, 0)
    figures.push(labelFigure(anchorX, coordinates[0].y - 8, `Vol ${totalVolume.toPrecision(4)} · ${endRow.timestamp ? 'profile' : ''}`, '#5b8cff'))
    return figures
  }

  const registerVolumeProfile = (name, totalStep, anchored) => register(name, totalStep, ({ coordinates, overlay }) => {
    const chart = typeof getChart === 'function' ? getChart() : null
    const data = chart && typeof chart.getDataList === 'function' ? chart.getDataList() : []
    return profileFigures(coordinates, overlay, data, chart, anchored)
  })
  registerVolumeProfile('qdFixedRangeVolumeProfile', 3, false)
  registerVolumeProfile('qdAnchoredVolumeProfile', 2, true)

  register('qdAnchoredVwap', 2, ({ coordinates, overlay }) => {
    const chart = typeof getChart === 'function' ? getChart() : null
    const rows = chart && typeof chart.getDataList === 'function' ? chart.getDataList() : []
    const anchor = resolveDataIndex(overlay.points?.[0], rows)
    if (!coordinates[0] || anchor < 0 || !rows.length || typeof chart?.convertToPixel !== 'function') return []
    let weightedPrice = 0
    let volume = 0
    const values = rows.slice(anchor).map(row => {
      const rowVolume = Math.max(0, Number(row.volume) || 0)
      const typical = (Number(row.high) + Number(row.low) + Number(row.close)) / 3
      weightedPrice += typical * rowVolume
      volume += rowVolume
      return { timestamp: row.timestamp, value: volume ? weightedPrice / volume : typical }
    })
    const points = chart.convertToPixel(values, { paneId: overlay.paneId })
    if (!Array.isArray(points) || points.length < 2) return []
    const line = { type: 'line', attrs: { coordinates: points }, styles: { style: 'stroke', color: '#ab47bc', size: 2 } }
    return [line, labelFigure(points[points.length - 1].x + 5, points[points.length - 1].y, 'AVWAP', '#ab47bc')]
  })

  const candlePatternFigures = (coordinates, overlay, data, chart, ghost = false) => {
    if (coordinates.length < 3 || !Array.isArray(data) || typeof chart?.convertToPixel !== 'function') return []
    const startIndex = resolveDataIndex(overlay.points?.[0], data)
    const endIndex = resolveDataIndex(overlay.points?.[1], data)
    if (startIndex < 0 || endIndex < 0) return []
    const source = data.slice(Math.min(startIndex, endIndex), Math.max(startIndex, endIndex) + 1)
    if (source.length < 2) return []
    const [sourceStart, sourceEnd, target] = coordinates
    const startValue = Number(overlay.points?.[0]?.value)
    const endValue = Number(overlay.points?.[1]?.value)
    const valueRange = endValue - startValue
    if (!Number.isFinite(valueRange) || Math.abs(valueRange) < 1e-12) return []
    const yPerValue = (sourceEnd.y - sourceStart.y) / valueRange
    const barWidth = Math.max(2, Math.min(8, Math.abs(sourceEnd.x - sourceStart.x) / source.length))
    const xStep = Math.max(barWidth + 1, Math.abs(sourceEnd.x - sourceStart.x) / Math.max(1, source.length - 1))
    const figures = []
    source.forEach((row, index) => {
      const x = target.x + index * xStep
      const convert = value => target.y + (Number(value) - startValue) * yPerValue
      const highY = convert(row.high)
      const lowY = convert(row.low)
      const openY = convert(row.open)
      const closeY = convert(row.close)
      const rising = Number(row.close) >= Number(row.open)
      const color = ghost ? 'rgba(91, 140, 255, 0.58)' : (rising ? '#089981' : '#f23645')
      figures.push(lineFigure({ x, y: highY }, { x, y: lowY }, color))
      figures.push({ type: 'rect', attrs: { x: x - barWidth / 2, y: Math.min(openY, closeY), width: barWidth, height: Math.max(1, Math.abs(closeY - openY)) }, styles: { style: 'stroke_fill', color, borderColor: color, borderSize: 1 } })
    })
    return figures
  }
  const registerCandlePattern = (name, ghost) => register(name, 4, ({ coordinates, overlay }) => {
    const chart = typeof getChart === 'function' ? getChart() : null
    const data = chart && typeof chart.getDataList === 'function' ? chart.getDataList() : []
    return candlePatternFigures(coordinates, overlay, data, chart, ghost)
  })
  registerCandlePattern('qdBarsPattern', false)
  registerCandlePattern('qdGhostFeed', true)

  register('qdEmoji', 2, ({ coordinates, overlay }) => {
    const point = coordinates[0]
    if (!point) return []
    return [{
      type: 'text',
      attrs: { x: point.x, y: point.y, text: overlay.extendData?.emoji || '😊', align: 'center', baseline: 'middle' },
      styles: { color: '#f5a623', size: 24, backgroundColor: 'transparent' }
    }]
  })

  register('qdRegressionTrend', 3, ({ coordinates, overlay }) => {
    if (!coordinates[0] || !coordinates[1]) return []
    const chart = typeof getChart === 'function' ? getChart() : null
    const data = chart && typeof chart.getDataList === 'function' ? chart.getDataList() : []
    const firstIndex = Number(overlay.points?.[0]?.dataIndex)
    const lastIndex = Number(overlay.points?.[1]?.dataIndex)
    if (!Array.isArray(data) || data.length < 2 || !Number.isFinite(firstIndex) || !Number.isFinite(lastIndex)) return [lineFigure(coordinates[0], coordinates[1])]
    const low = Math.max(0, Math.min(firstIndex, lastIndex))
    const high = Math.min(data.length - 1, Math.max(firstIndex, lastIndex))
    const rows = data.slice(low, high + 1)
    if (rows.length < 2) return [lineFigure(coordinates[0], coordinates[1])]
    const meanX = (rows.length - 1) / 2
    const meanY = rows.reduce((sum, row) => sum + Number(row.close), 0) / rows.length
    const denominator = rows.reduce((sum, _, index) => sum + Math.pow(index - meanX, 2), 0)
    const slope = rows.reduce((sum, row, index) => sum + (index - meanX) * (Number(row.close) - meanY), 0) / (denominator || 1)
    const startPrice = meanY + slope * (0 - meanX)
    const endPrice = meanY + slope * (rows.length - 1 - meanX)
    const points = chart.convertToPixel([
      { timestamp: rows[0].timestamp, value: startPrice },
      { timestamp: rows[rows.length - 1].timestamp, value: endPrice }
    ], { paneId: overlay.paneId })
    if (!Array.isArray(points) || !points[0] || !points[1]) return [lineFigure(coordinates[0], coordinates[1])]
    const residuals = rows.map((row, index) => Math.abs(Number(row.close) - (meanY + slope * (index - meanX))))
    const spread = Math.max(...residuals)
    const upperPrice = chart.convertToPixel([{ timestamp: rows[0].timestamp, value: startPrice + spread }, { timestamp: rows[rows.length - 1].timestamp, value: endPrice + spread }], { paneId: overlay.paneId })
    const lowerPrice = chart.convertToPixel([{ timestamp: rows[0].timestamp, value: startPrice - spread }, { timestamp: rows[rows.length - 1].timestamp, value: endPrice - spread }], { paneId: overlay.paneId })
    return [lineFigure(points[0], points[1]), ...(Array.isArray(upperPrice) && Array.isArray(lowerPrice) ? [lineFigure(upperPrice[0], upperPrice[1], '#94a3b8', [4, 3]), lineFigure(lowerPrice[0], lowerPrice[1], '#94a3b8', [4, 3])] : [])]
  })

  register('qdBrush', 3, ({ coordinates, overlay }) => {
    const chart = typeof getChart === 'function' ? getChart() : null
    const path = overlay.extendData?.path
    if (!chart || !Array.isArray(path) || path.length < 2 || typeof chart.convertToPixel !== 'function') {
      return coordinates.length > 1 ? [lineFigure(coordinates[0], coordinates[1])] : []
    }
    const pixels = chart.convertToPixel(path, { paneId: overlay.paneId })
    const highlighter = overlay.extendData?.drawingTool === 'highlighter'
    return Array.isArray(pixels) && pixels.length > 1 ? [{ type: 'line', attrs: { coordinates: pixels }, styles: { style: 'stroke', color: highlighter ? 'rgba(255, 214, 0, 0.45)' : '#5b8cff', size: highlighter ? 10 : 2 } }] : []
  }, {
    performEventMoveForDrawing: function ({ currentStep, points, performPoint }) {
      if (currentStep !== 2 || !this.extendData) return
      const path = Array.isArray(this.extendData.path) ? this.extendData.path : []
      if (!path.length && points[0]) path.push({ timestamp: points[0].timestamp, dataIndex: points[0].dataIndex, value: points[0].value })
      const previous = path[path.length - 1]
      if (!previous || Math.abs(Number(previous.dataIndex) - Number(performPoint.dataIndex)) > 0 || Math.abs(Number(previous.value) - Number(performPoint.value)) > 0) {
        path.push({ timestamp: performPoint.timestamp, dataIndex: performPoint.dataIndex, value: performPoint.value })
        this.extendData.path = path
      }
      if (!points[0]) points[0] = performPoint
    }
  })
}

/** Encapsulates the KLineCharts overlay API used by the drawing system. */
export default class KlineChartDrawingAdapter {
  constructor({ getChart, getMeasureStyles, onOverlayChanged }) {
    this.getChart = getChart
    this.getMeasureStyles = getMeasureStyles
    this.onOverlayChanged = onOverlayChanged
  }

  setOverlayChangeHandler(handler) {
    this.onOverlayChanged = handler
  }

  changeHandler() {
    return ({ overlay }) => {
      if (overlay && typeof this.onOverlayChanged === 'function') this.onOverlayChanged(overlay)
      return false
    }
  }

  chart() {
    return typeof this.getChart === 'function' ? this.getChart() : null
  }

  finalizePositionTool(id) {
    const chart = this.chart()
    const overlay = chart && typeof chart.getOverlayById === 'function' ? chart.getOverlayById(id) : null
    if (!chart || !overlay || overlay.name !== 'qdPositionTool' || !Array.isArray(overlay.points) || overlay.points.length !== 2) return false
    const [entry, stopHandle] = overlay.points
    const entryPrice = Number(entry?.value)
    const stopHandlePrice = Number(stopHandle?.value)
    if (!Number.isFinite(entryPrice) || !Number.isFinite(stopHandlePrice)) return false
    const side = overlay.extendData?.side === 'short' ? 'short' : 'long'
    const distance = Math.max(Math.abs(entryPrice - stopHandlePrice), Math.abs(entryPrice) * 0.0001, 1e-8)
    const stopPrice = entryPrice + (side === 'long' ? -distance : distance)
    const targetPrice = entryPrice + (side === 'long' ? distance : -distance) * 1.5
    const entryAnchor = { ...entry }
    const stop = { ...entry, value: stopPrice }
    const width = { ...stopHandle, value: entryPrice }
    const target = { ...entry, value: targetPrice }
    chart.overrideOverlay({ id, points: [entryAnchor, stop, width, target] })
    return true
  }

  createDrawing(toolName, { magnetEnabled = false, locked = false } = {}) {
    const chart = this.chart()
    const definition = getDrawingToolDefinition(toolName)
    if (!chart || !definition || typeof chart.createOverlay !== 'function') return null

    const extendData = { isDrawing: true, drawingTool: toolName, pointLabels: definition.pointLabels || null }
    if (definition.symbol) extendData.emoji = definition.symbol
    if (definition.side) extendData.side = definition.side
    const config = {
      name: definition.overlay,
      lock: Boolean(locked),
      mode: magnetEnabled ? 'weak_magnet' : 'normal',
      extendData,
      onPressedMoveEnd: this.changeHandler()
    }
    if (definition.overlay === 'priceRangeMeasure') {
      config.styles = typeof this.getMeasureStyles === 'function' ? this.getMeasureStyles() : undefined
      extendData.side = definition.side || 'long'
    }

    return chart.createOverlay(config)
  }

  createRecord(record) {
    const chart = this.chart()
    if (!chart || !record || typeof chart.createOverlay !== 'function') return null
    return chart.createOverlay({
      name: record.name,
      points: record.points,
      lock: Boolean(record.lock),
      visible: record.visible !== false,
      mode: record.mode || 'normal',
      modeSensitivity: record.modeSensitivity,
      styles: record.styles,
      extendData: record.extendData,
      onPressedMoveEnd: this.changeHandler()
    })
  }

  getRecord(id) {
    const chart = this.chart()
    if (!chart || !id || typeof chart.getOverlayById !== 'function') return null
    try { return serializeDrawingOverlay(chart.getOverlayById(id)) } catch (_) { return null }
  }

  setOverlay(id, properties) {
    const chart = this.chart()
    if (!chart || !id || typeof chart.overrideOverlay !== 'function') return false
    chart.overrideOverlay({ id, ...properties })
    return true
  }

  remove(id) {
    const chart = this.chart()
    if (!chart || !id || typeof chart.removeOverlay !== 'function') return false
    chart.removeOverlay(id)
    return true
  }

  cancelActive() {
    // Active drawing overlays are created and removed by ChartDrawingController.
    // KLineCharts 9.8.12 expects an override object here; passing null throws
    // before a newly selected tool can be created, leaving the toolbar in cursor mode.
  }
}
