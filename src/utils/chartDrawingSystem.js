/**
 * Chart drawing definitions and persistence helpers.
 * Drawing records are stored locally per symbol, market and timeframe so they
 * never leak between instruments or chart intervals.
 */

export const DRAWING_GROUPS = [
  { id: 'trend', icon: 'line', titleKey: 'dashboard.indicator.drawing.trendTools' },
  { id: 'fibonacci', icon: 'rise', titleKey: 'dashboard.indicator.drawing.fibonacciGannTools' },
  { id: 'patterns', icon: 'deployment-unit', titleKey: 'dashboard.indicator.drawing.patternsCyclesTools' },
  { id: 'forecast', icon: 'line-chart', titleKey: 'dashboard.indicator.drawing.forecastVolumeTools' },
  { id: 'shapes', icon: 'border', titleKey: 'dashboard.indicator.drawing.shapeTools' },
  { id: 'annotations', icon: 'font-size', titleKey: 'dashboard.indicator.drawing.annotationTools' },
  { id: 'icons', icon: 'smile', titleKey: 'dashboard.indicator.drawing.iconTools' },
  { id: 'measure', icon: 'column-height', titleKey: 'dashboard.indicator.drawing.measureTools' }
]

export const DRAWING_GROUP_ALIASES = {
  channels: 'trend',
  gann: 'fibonacci',
  cycles: 'patterns',
  volume: 'forecast'
}

export const DRAWING_TOOL_DEFINITIONS = [
  { name: 'measure', icon: 'column-height', group: 'measure', overlay: 'priceRangeMeasure' },
  { name: 'line', icon: 'line', group: 'trend', overlay: 'segment' },
  { name: 'infoLine', icon: 'line', group: 'trend', overlay: 'qdInfoLine' },
  { name: 'extendedLine', icon: 'line', group: 'trend', overlay: 'qdExtendedLine' },
  { name: 'trendAngle', icon: 'rise', group: 'trend', overlay: 'qdTrendAngle' },
  { name: 'horizontalLine', icon: 'minus', group: 'trend', overlay: 'horizontalStraightLine' },
  { name: 'horizontalRay', icon: 'arrow-right', group: 'trend', overlay: 'horizontalRayLine' },
  { name: 'horizontalSegment', icon: 'minus', group: 'trend', overlay: 'horizontalSegment' },
  { name: 'verticalLine', icon: 'column-width', group: 'trend', overlay: 'verticalStraightLine' },
  { name: 'verticalRay', icon: 'column-height', group: 'trend', overlay: 'verticalRayLine' },
  { name: 'verticalSegment', icon: 'column-height', group: 'trend', overlay: 'verticalSegment' },
  { name: 'ray', icon: 'arrow-right', group: 'trend', overlay: 'rayLine' },
  { name: 'arrow', icon: 'arrow-right', group: 'trend', overlay: 'qdArrow' },
  { name: 'straightLine', icon: 'line', group: 'trend', overlay: 'straightLine' },
  { name: 'crossline', icon: 'plus', group: 'trend', overlay: 'qdCrosshair' },
  { name: 'parallelStraightLine', icon: 'bars', group: 'trend', overlay: 'parallelStraightLine' },
  { name: 'crosslineCursor', icon: 'plus', group: 'trend', overlay: 'qdCrosshair' },
  { name: 'parallelChannel', icon: 'bars', group: 'channels', overlay: 'qdParallelChannel' },
  { name: 'regressionTrend', icon: 'line', group: 'channels', overlay: 'qdRegressionTrend' },
  { name: 'disjointChannel', icon: 'border', group: 'channels', overlay: 'qdDisjointChannel' },
  { name: 'pitchfork', icon: 'deployment-unit', group: 'channels', overlay: 'qdPitchfork' },
  { name: 'schiffPitchfork', icon: 'deployment-unit', group: 'channels', overlay: 'qdPitchfork' },
  { name: 'modifiedSchiffPitchfork', icon: 'deployment-unit', group: 'channels', overlay: 'qdPitchfork' },
  { name: 'insidePitchfork', icon: 'deployment-unit', group: 'channels', overlay: 'qdPitchfork' },
  { name: 'flatTopBottom', icon: 'border', group: 'channels', overlay: 'qdDisjointChannel' },
  { name: 'gannFan', icon: 'rise', group: 'gann', overlay: 'qdGannFan' },
  { name: 'gannBox', icon: 'border', group: 'gann', overlay: 'qdGannBox' },
  { name: 'gannSquare', icon: 'border', group: 'gann', overlay: 'qdGannSquare' },
  { name: 'gannSquareFixed', icon: 'border', group: 'gann', overlay: 'qdGannSquare' },
  { name: 'fibonacciLine', icon: 'rise', group: 'fibonacci', overlay: 'fibonacciLine' },
  { name: 'fibonacciExtension', icon: 'rise', group: 'fibonacci', overlay: 'qdFibonacciExtension' },
  { name: 'fibonacciChannel', icon: 'bars', group: 'fibonacci', overlay: 'qdFibonacciChannel' },
  { name: 'fibonacciTimeZone', icon: 'column-width', group: 'fibonacci', overlay: 'qdFibonacciTimeZone' },
  { name: 'fibonacciRetracement', icon: 'rise', group: 'fibonacci', overlay: 'fibonacciLine' },
  { name: 'trendBasedFibTime', icon: 'column-width', group: 'fibonacci', overlay: 'qdFibonacciTimeZone' },
  { name: 'fibonacciFan', icon: 'rise', group: 'fibonacci', overlay: 'qdGannFan' },
  { name: 'fibonacciCircles', icon: 'scan', group: 'fibonacci', overlay: 'qdFibonacciCircles' },
  { name: 'fibonacciSpiral', icon: 'retweet', group: 'fibonacci', overlay: 'qdFibonacciSpiral' },
  { name: 'fibonacciArcs', icon: 'retweet', group: 'fibonacci', overlay: 'qdFibonacciArcs' },
  { name: 'fibonacciWedge', icon: 'rise', group: 'fibonacci', overlay: 'qdParallelChannel' },
  { name: 'pitchfan', icon: 'rise', group: 'fibonacci', overlay: 'qdGannFan' },
  { name: 'abcdPattern', icon: 'deployment-unit', group: 'patterns', overlay: 'qdPatternABCD', pointLabels: ['A', 'B', 'C', 'D'] },
  { name: 'trianglePattern', icon: 'deployment-unit', group: 'patterns', overlay: 'qdPatternTriangle', pointLabels: ['A', 'B', 'C'] },
  { name: 'headAndShoulders', icon: 'deployment-unit', group: 'patterns', overlay: 'qdPatternFive', pointLabels: ['LS', 'H', 'RS', 'N', 'BR'] },
  { name: 'xabcdPattern', icon: 'deployment-unit', group: 'patterns', overlay: 'qdPatternFive', pointLabels: ['X', 'A', 'B', 'C', 'D'] },
  { name: 'cypherPattern', icon: 'deployment-unit', group: 'patterns', overlay: 'qdPatternFive', pointLabels: ['X', 'A', 'B', 'C', 'D'] },
  { name: 'threeDrives', icon: 'deployment-unit', group: 'patterns', overlay: 'qdPatternFive', pointLabels: ['0', '1', '2', '3', '4'] },
  { name: 'elliottImpulse', icon: 'deployment-unit', group: 'patterns', overlay: 'qdElliottImpulse', pointLabels: ['0', '1', '2', '3', '4', '5'] },
  { name: 'elliottCorrection', icon: 'deployment-unit', group: 'patterns', overlay: 'qdElliottCorrection', pointLabels: ['A', 'B', 'C'] },
  { name: 'elliottTriangle', icon: 'deployment-unit', group: 'patterns', overlay: 'qdElliottTriangle', pointLabels: ['A', 'B', 'C', 'D', 'E'] },
  { name: 'elliottDoubleCombo', icon: 'deployment-unit', group: 'patterns', overlay: 'qdElliottDoubleCombo', pointLabels: ['W', 'X', 'Y'] },
  { name: 'elliottTripleCombo', icon: 'deployment-unit', group: 'patterns', overlay: 'qdElliottTripleCombo', pointLabels: ['W', 'X', 'Y', 'X', 'Z'] },
  { name: 'cyclicLines', icon: 'column-width', group: 'cycles', overlay: 'qdFibonacciTimeZone' },
  { name: 'timeCycles', icon: 'column-width', group: 'cycles', overlay: 'qdFibonacciTimeZone' },
  { name: 'sineLine', icon: 'line-chart', group: 'cycles', overlay: 'qdSineLine' },
  { name: 'positionForecast', icon: 'line-chart', group: 'forecast', overlay: 'qdPositionForecast' },
  { name: 'barsPattern', icon: 'bar-chart', group: 'forecast', overlay: 'qdBarsPattern' },
  { name: 'ghostFeed', icon: 'eye', group: 'forecast', overlay: 'qdGhostFeed' },
  { name: 'sector', icon: 'border', group: 'forecast', overlay: 'qdRectangle' },
  { name: 'anchoredVwap', icon: 'line-chart', group: 'volume', overlay: 'qdAnchoredVwap' },
  { name: 'fixedRangeVolumeProfile', icon: 'bar-chart', group: 'volume', overlay: 'qdFixedRangeVolumeProfile' },
  { name: 'anchoredVolumeProfile', icon: 'bar-chart', group: 'volume', overlay: 'qdAnchoredVolumeProfile' },
  { name: 'rectangle', icon: 'border', group: 'shapes', overlay: 'qdRectangle' },
  { name: 'circle', icon: 'scan', group: 'shapes', overlay: 'circle' },
  { name: 'polygon', icon: 'deployment-unit', group: 'shapes', overlay: 'polygon' },
  { name: 'arc', icon: 'retweet', group: 'shapes', overlay: 'arc' },
  { name: 'rotatedRectangle', icon: 'border', group: 'shapes', overlay: 'qdRotatedRectangle' },
  { name: 'path', icon: 'edit', group: 'shapes', overlay: 'qdBrush' },
  { name: 'ellipse', icon: 'scan', group: 'shapes', overlay: 'circle' },
  { name: 'polyline', icon: 'line', group: 'shapes', overlay: 'polygon' },
  { name: 'curve', icon: 'retweet', group: 'shapes', overlay: 'arc' },
  { name: 'doubleCurve', icon: 'retweet', group: 'shapes', overlay: 'arc' },
  { name: 'highlighter', icon: 'highlight', group: 'shapes', overlay: 'qdBrush' },
  { name: 'arrowMarker', icon: 'arrow-right', group: 'shapes', overlay: 'qdArrow' },
  { name: 'arrowMarkUp', icon: 'caret-up', group: 'shapes', overlay: 'qdArrow' },
  { name: 'arrowMarkDown', icon: 'caret-down', group: 'shapes', overlay: 'qdArrow' },
  { name: 'brush', icon: 'edit', group: 'shapes', overlay: 'qdBrush' },
  { name: 'priceLine', icon: 'dollar', group: 'shapes', overlay: 'priceLine' },
  { name: 'priceChannelLine', icon: 'border', group: 'channels', overlay: 'priceChannelLine' },
  { name: 'longPosition', icon: 'rise', group: 'measure', overlay: 'qdPositionTool', side: 'long' },
  { name: 'shortPosition', icon: 'fall', group: 'measure', overlay: 'qdPositionTool', side: 'short' },
  { name: 'dateRange', icon: 'calendar', group: 'measure', overlay: 'qdDateRange' },
  { name: 'priceRange', icon: 'dollar', group: 'measure', overlay: 'qdPriceRange' },
  { name: 'datePriceRange', icon: 'column-height', group: 'measure', overlay: 'priceRangeMeasure' },
  { name: 'projection', icon: 'line', group: 'measure', overlay: 'qdProjection' },
  { name: 'simpleAnnotation', icon: 'edit', group: 'annotations', overlay: 'simpleAnnotation' },
  { name: 'simpleTag', icon: 'tag', group: 'annotations', overlay: 'simpleTag' },
  { name: 'text', icon: 'font-size', group: 'annotations', overlay: 'text' },
  { name: 'note', icon: 'file-text', group: 'annotations', overlay: 'simpleAnnotation' },
  { name: 'priceNote', icon: 'dollar', group: 'annotations', overlay: 'simpleAnnotation' },
  { name: 'pin', icon: 'pushpin', group: 'annotations', overlay: 'simpleTag' },
  { name: 'table', icon: 'table', group: 'annotations', overlay: 'simpleAnnotation' },
  { name: 'callout', icon: 'message', group: 'annotations', overlay: 'simpleAnnotation' },
  { name: 'comment', icon: 'message', group: 'annotations', overlay: 'simpleAnnotation' },
  { name: 'priceLabel', icon: 'tag', group: 'annotations', overlay: 'simpleTag' },
  { name: 'signpost', icon: 'flag', group: 'annotations', overlay: 'simpleTag' },
  { name: 'flagMark', icon: 'flag', group: 'annotations', overlay: 'simpleTag' },
  { name: 'image', icon: 'picture', group: 'annotations', overlay: 'simpleAnnotation' },
  { name: 'post', icon: 'file-text', group: 'annotations', overlay: 'simpleAnnotation' },
  { name: 'idea', icon: 'bulb', group: 'annotations', overlay: 'simpleAnnotation' },
  { name: 'emoji', icon: 'smile', group: 'icons', overlay: 'qdEmoji', symbol: '😊' },
  { name: 'iconThumbsUp', icon: 'like', group: 'icons', overlay: 'qdEmoji', symbol: '👍' },
  { name: 'iconHeart', icon: 'heart', group: 'icons', overlay: 'qdEmoji', symbol: '❤️' },
  { name: 'iconFire', icon: 'fire', group: 'icons', overlay: 'qdEmoji', symbol: '🔥' },
  { name: 'iconStar', icon: 'star', group: 'icons', overlay: 'qdEmoji', symbol: '⭐' },
  { name: 'iconBull', icon: 'rise', group: 'icons', overlay: 'qdEmoji', symbol: '🐂' },
  { name: 'iconBear', icon: 'fall', group: 'icons', overlay: 'qdEmoji', symbol: '🐻' },
  { name: 'iconRocket', icon: 'rocket', group: 'icons', overlay: 'qdEmoji', symbol: '🚀' },
  { name: 'iconWarning', icon: 'warning', group: 'icons', overlay: 'qdEmoji', symbol: '⚠️' },
  { name: 'iconCheck', icon: 'check-circle', group: 'icons', overlay: 'qdEmoji', symbol: '✅' },
  { name: 'iconFlag', icon: 'flag', group: 'icons', overlay: 'qdEmoji', symbol: '🚩' },
  { name: 'iconTarget', icon: 'aim', group: 'icons', overlay: 'qdEmoji', symbol: '🎯' },
  { name: 'iconMoney', icon: 'dollar', group: 'icons', overlay: 'qdEmoji', symbol: '💰' }
]

const STORAGE_PREFIX = 'quantdinger.chart.drawings.v1'

export const createDrawingStorageKey = ({ symbol, market, marketType, exchangeId, instrumentId, timeframe }) => {
  const scope = [market || 'market', marketType || 'spot', exchangeId || 'default', instrumentId || symbol || 'unknown', timeframe || '1H']
    .map(value => encodeURIComponent(String(value).trim().toUpperCase()))
    .join(':')
  return `${STORAGE_PREFIX}:${scope}`
}

export const readDrawingRecords = (key) => {
  try {
    if (typeof window === 'undefined') return []
    const records = JSON.parse(window.localStorage.getItem(key) || '[]')
    return Array.isArray(records) ? records.filter(record => record && record.name && Array.isArray(record.points)) : []
  } catch (_) {
    return []
  }
}

export const writeDrawingRecords = (key, records) => {
  try {
    if (typeof window === 'undefined') return false
    window.localStorage.setItem(key, JSON.stringify(records))
    return true
  } catch (_) {
    return false
  }
}

export const getDrawingToolDefinition = (name) => DRAWING_TOOL_DEFINITIONS.find(tool => tool.name === name) || null

export const serializeDrawingOverlay = (overlay) => {
  if (!overlay || !overlay.name || !Array.isArray(overlay.points) || overlay.points.length < 1) return null
  return {
    name: overlay.name,
    points: overlay.points.map(point => ({
      timestamp: point.timestamp,
      value: point.value,
      dataIndex: point.dataIndex
    })),
    lock: Boolean(overlay.lock),
    visible: overlay.visible !== false,
    mode: overlay.mode,
    modeSensitivity: overlay.modeSensitivity,
    styles: overlay.styles || null,
    extendData: overlay.extendData || null
  }
}
