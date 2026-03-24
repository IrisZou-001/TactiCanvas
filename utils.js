export function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v))
}

export function debounce(fn, waitMs) {
  let t = 0
  return (...args) => {
    if (t) window.clearTimeout(t)
    t = window.setTimeout(() => fn(...args), waitMs)
  }
}

export function distPointToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1
  const dy = y2 - y1
  if (dx === 0 && dy === 0) return Math.hypot(px - x1, py - y1)
  const t = ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy)
  const tt = clamp(t, 0, 1)
  const cx = x1 + tt * dx
  const cy = y1 + tt * dy
  return Math.hypot(px - cx, py - cy)
}

export function getCssVarPx(el, name, fallback) {
  const v = window.getComputedStyle(el).getPropertyValue(name).trim()
  const n = Number.parseFloat(v)
  return Number.isFinite(n) ? n : fallback
}

export function getLocalPoint(evt, container) {
  const r = container.getBoundingClientRect()
  return { x: evt.clientX - r.left, y: evt.clientY - r.top }
}

