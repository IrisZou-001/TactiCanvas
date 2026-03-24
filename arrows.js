import { distPointToSegment, clamp } from './utils.js'
import { nxnyToPx } from './formation.js'

function drawArrow(ctx, a, b, style) {
  const { lineWidth, stroke, shadow } = style
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len = Math.hypot(dx, dy)
  if (len < 6) return

  const ang = Math.atan2(dy, dx)
  const headLen = Math.max(10, lineWidth * 4.5)
  const headAng = Math.PI / 7
  const hx1 = b.x - headLen * Math.cos(ang - headAng)
  const hy1 = b.y - headLen * Math.sin(ang - headAng)
  const hx2 = b.x - headLen * Math.cos(ang + headAng)
  const hy2 = b.y - headLen * Math.sin(ang + headAng)

  ctx.save()
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.lineWidth = lineWidth
  ctx.strokeStyle = stroke
  ctx.shadowColor = shadow.color
  ctx.shadowBlur = shadow.blur
  ctx.shadowOffsetX = shadow.ox
  ctx.shadowOffsetY = shadow.oy
  ctx.beginPath()
  ctx.moveTo(a.x, a.y)
  ctx.lineTo(b.x, b.y)
  ctx.stroke()

  ctx.shadowColor = 'transparent'
  ctx.fillStyle = stroke
  ctx.beginPath()
  ctx.moveTo(b.x, b.y)
  ctx.lineTo(hx1, hy1)
  ctx.lineTo(hx2, hy2)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

export function renderArrows(drawCanvas, size, pitchRect, arrows, preview) {
  const ctx = drawCanvas.getContext('2d')
  if (!ctx) return
  const dpr = window.devicePixelRatio || 1
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, size.w, size.h)

  const lineWidth = Math.max(2, Math.min(pitchRect.w, pitchRect.h) * 0.006)
  const style = {
    lineWidth,
    stroke: 'rgba(255,255,255,0.86)',
    shadow: { color: 'rgba(0,0,0,0.35)', blur: 10, ox: 0, oy: 6 },
  }

  const all = preview ? [...arrows, preview] : arrows
  for (const a of all) {
    const p1 = nxnyToPx(pitchRect, a.nx1, a.ny1)
    const p2 = nxnyToPx(pitchRect, a.nx2, a.ny2)
    drawArrow(ctx, p1, p2, style)
  }
}

export function eraseArrowsAt(arrows, pitchRect, normPt, radiusPx) {
  const pt = nxnyToPx(pitchRect, normPt.nx, normPt.ny)
  const remain = []
  for (const a of arrows) {
    const p1 = nxnyToPx(pitchRect, a.nx1, a.ny1)
    const p2 = nxnyToPx(pitchRect, a.nx2, a.ny2)
    const d = distPointToSegment(pt.x, pt.y, p1.x, p1.y, p2.x, p2.y)
    if (d > radiusPx) remain.push(a)
  }
  return remain
}

export function pxToPitchNormClamped(pitchRect, pt) {
  const clamped = {
    x: clamp(pt.x, pitchRect.x, pitchRect.x + pitchRect.w),
    y: clamp(pt.y, pitchRect.y, pitchRect.y + pitchRect.h),
  }
  return {
    nx: clamp((clamped.x - pitchRect.x) / pitchRect.w, 0, 1),
    ny: clamp((clamped.y - pitchRect.y) / pitchRect.h, 0, 1),
  }
}

