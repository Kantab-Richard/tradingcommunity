import { readChartDrawingClipboard, writeChartDrawingClipboard } from './chartContextMenu.js'

/** Coordinates drawing tool state and overlay lifecycle independently of Vue. */
export default class ChartDrawingController {
  constructor({ adapter, onStateChange, onChange } = {}) {
    this.adapter = adapter
    this.onStateChange = onStateChange
    this.onChange = onChange
    this.overlayIds = new Set()
    this.activeOverlayId = null
    this.suppressChanges = false
    this.undoStack = []
    this.redoStack = []
    this.lastSnapshot = '[]'
    this.adapter?.setOverlayChangeHandler?.(overlay => this.overlayChanged(overlay))
    this.state = {
      activeTool: null,
      keepDrawing: false,
      magnetEnabled: false,
      locked: false,
      hidden: false,
      canUndo: false,
      canRedo: false,
      canPaste: Boolean(readChartDrawingClipboard())
    }
  }

  snapshot() {
    return { ...this.state, overlayIds: Array.from(this.overlayIds) }
  }

  notify(persist = false) {
    if (persist && !this.suppressChanges) this.recordHistory(this.records())
    this.state.canUndo = this.undoStack.length > 0
    this.state.canRedo = this.redoStack.length > 0
    if (typeof this.onStateChange === 'function') this.onStateChange(this.snapshot())
    if (persist && !this.suppressChanges && typeof this.onChange === 'function') this.onChange(this.records())
  }

  track(id) {
    if (!id) return
    this.overlayIds.add(id)
    this.notify()
  }

  records() {
    if (!this.adapter || typeof this.adapter.getRecord !== 'function') return []
    return Array.from(this.overlayIds).map(id => this.adapter.getRecord(id)).filter(Boolean)
  }

  recordHistory(records) {
    const nextSnapshot = JSON.stringify(records)
    if (nextSnapshot === this.lastSnapshot) return
    this.undoStack.push(JSON.parse(this.lastSnapshot))
    if (this.undoStack.length > 100) this.undoStack.shift()
    this.redoStack = []
    this.lastSnapshot = nextSnapshot
  }

  applyHistorySnapshot(records) {
    this.restore(records, { resetHistory: false })
    this.lastSnapshot = JSON.stringify(records)
    if (typeof this.onChange === 'function') this.onChange(this.records())
    this.notify()
  }

  undo() {
    if (!this.undoStack.length) return
    this.redoStack.push(this.records())
    this.applyHistorySnapshot(this.undoStack.pop())
  }

  redo() {
    if (!this.redoStack.length) return
    this.undoStack.push(this.records())
    this.applyHistorySnapshot(this.redoStack.pop())
  }

  copyLastDrawing() {
    const record = this.records().slice(-1)[0]
    if (!record || !writeChartDrawingClipboard(record)) return false
    this.state.canPaste = true
    this.notify()
    return true
  }

  pasteDrawing() {
    const record = readChartDrawingClipboard()
    if (!record) return false
    const id = this.adapter?.createRecord(record)
    if (!id) return false
    this.overlayIds.add(id)
    this.notify(true)
    return true
  }

  addRecord(record) {
    const id = this.adapter?.createRecord(record)
    if (!id) return null
    this.overlayIds.add(id)
    this.notify(true)
    return id
  }

  select(toolName) {
    if (!toolName) return this.cancel()
    if (this.state.activeTool === toolName) return this.cancel()
    if (this.activeOverlayId) {
      this.adapter?.remove(this.activeOverlayId)
      this.overlayIds.delete(this.activeOverlayId)
      this.activeOverlayId = null
    }
    this.state.activeTool = toolName
    this.adapter?.cancelActive()
    const id = this.adapter?.createDrawing(toolName, {
      magnetEnabled: this.state.magnetEnabled,
      locked: this.state.locked
    })
    if (!id) this.state.activeTool = null
    else {
      this.overlayIds.add(id)
      this.activeOverlayId = id
    }
    this.notify()
    return id || null
  }

  cancel() {
    if (this.activeOverlayId) {
      this.adapter?.remove(this.activeOverlayId)
      this.overlayIds.delete(this.activeOverlayId)
      this.activeOverlayId = null
    }
    this.state.activeTool = null
    this.adapter?.cancelActive()
    this.notify()
  }

  complete(id) {
    if (id) this.overlayIds.add(id)
    if (!id || id === this.activeOverlayId) this.activeOverlayId = null
    const completedTool = this.state.activeTool
    if (!completedTool) return
    this.adapter?.cancelActive()
    if (this.state.keepDrawing) {
      setTimeout(() => {
        if (this.state.activeTool !== completedTool) return
        const nextId = this.adapter?.createDrawing(completedTool, {
          magnetEnabled: this.state.magnetEnabled,
          locked: this.state.locked
        })
        if (nextId) this.overlayIds.add(nextId)
        this.activeOverlayId = nextId || null
        this.notify()
      }, 0)
    } else {
      this.state.activeTool = null
      this.notify()
    }
    this.notify(true)
  }

  setFlag(name, value) {
    if (!Object.prototype.hasOwnProperty.call(this.state, name) || name === 'activeTool') return
    this.state[name] = Boolean(value)
    const properties = {
      locked: { lock: this.state.locked },
      hidden: { visible: !this.state.hidden },
      magnetEnabled: { mode: this.state.magnetEnabled ? 'weak_magnet' : 'normal' }
    }[name]
    if (properties) this.overlayIds.forEach(id => this.adapter?.setOverlay(id, properties))
    this.notify(true)
  }

  toggleFlag(name) {
    this.setFlag(name, !this.state[name])
  }

  remove(id) {
    if (!id || !this.overlayIds.has(id)) return
    this.overlayIds.delete(id)
    if (this.activeOverlayId === id) this.activeOverlayId = null
    this.notify(true)
  }

  deleteDrawing(id) {
    if (!id || !this.overlayIds.has(id)) return
    this.adapter?.remove(id)
    this.remove(id)
  }

  overlayChanged(overlay) {
    if (!overlay || !overlay.id || this.activeOverlayId === overlay.id) return
    this.overlayIds.add(overlay.id)
    this.notify(true)
  }

  clear({ persist = true } = {}) {
    this.suppressChanges = true
    Array.from(this.overlayIds).forEach(id => this.adapter?.remove(id))
    this.overlayIds.clear()
    this.activeOverlayId = null
    this.state.activeTool = null
    this.adapter?.cancelActive()
    this.suppressChanges = false
    this.notify(persist)
  }

  restore(records = [], { resetHistory = true } = {}) {
    this.clear({ persist: false })
    records.forEach(record => {
      const id = this.adapter?.createRecord(record)
      if (id) this.overlayIds.add(id)
    })
    this.state.activeTool = null
    this.state.locked = records.length > 0 && records.every(record => Boolean(record.lock))
    this.state.hidden = records.length > 0 && records.every(record => record.visible === false)
    this.state.magnetEnabled = records.some(record => record.mode === 'weak_magnet' || record.mode === 'strong_magnet')
    if (resetHistory) {
      this.undoStack = []
      this.redoStack = []
      this.lastSnapshot = JSON.stringify(records)
    }
    this.notify()
  }
}
