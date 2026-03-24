import { MODE_CONFIG } from './config.js'

export function computePitchRect(containerW, containerH, mode) {
  const cfg = MODE_CONFIG[mode]
  const pad = Math.min(containerW, containerH) * cfg.pitchInset
  const availW = Math.max(100, containerW - pad * 2)
  const availH = Math.max(100, containerH - pad * 2)

  const aspect = 1.5
  let w = availW
  let h = w / aspect
  if (h > availH) {
    h = availH
    w = h * aspect
  }
  const x = (containerW - w) / 2
  const y = (containerH - h) / 2
  return { x, y, w, h }
}

export function drawPitch(ctx, containerW, containerH, pitchRect) {
  ctx.clearRect(0, 0, containerW, containerH)

  const bg = ctx.createLinearGradient(0, 0, 0, containerH)
  bg.addColorStop(0, '#07121e')
  bg.addColorStop(1, '#060c15')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, containerW, containerH)

  const g = ctx.createLinearGradient(pitchRect.x, pitchRect.y, pitchRect.x + pitchRect.w, pitchRect.y + pitchRect.h)
  g.addColorStop(0, '#0b6b3a')
  g.addColorStop(0.55, '#0a7a3e')
  g.addColorStop(1, '#075d33')
  ctx.fillStyle = g
  ctx.fillRect(pitchRect.x, pitchRect.y, pitchRect.w, pitchRect.h)

  const stripeCount = 10
  for (let i = 0; i < stripeCount; i += 1) {
    const isLight = i % 2 === 0
    ctx.fillStyle = isLight ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.04)'
    const sx = pitchRect.x + (pitchRect.w / stripeCount) * i
    ctx.fillRect(sx, pitchRect.y, pitchRect.w / stripeCount, pitchRect.h)
  }

  const lineW = Math.max(1.2, Math.min(pitchRect.w, pitchRect.h) * 0.003)
  ctx.strokeStyle = 'rgba(255,255,255,0.62)'
  ctx.lineWidth = lineW
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'

  ctx.strokeRect(pitchRect.x, pitchRect.y, pitchRect.w, pitchRect.h)

  const midX = pitchRect.x + pitchRect.w / 2
  ctx.beginPath()
  ctx.moveTo(midX, pitchRect.y)
  ctx.lineTo(midX, pitchRect.y + pitchRect.h)
  ctx.stroke()

  const centerY = pitchRect.y + pitchRect.h / 2
  const centerR = pitchRect.h * 0.13
  ctx.beginPath()
  ctx.arc(midX, centerY, centerR, 0, Math.PI * 2)
  ctx.stroke()
  ctx.fillStyle = 'rgba(255,255,255,0.62)'
  ctx.beginPath()
  ctx.arc(midX, centerY, lineW * 1.2, 0, Math.PI * 2)
  ctx.fill()

  const penW = pitchRect.w * 0.16
  const penH = pitchRect.h * 0.44
  const goalW = pitchRect.w * 0.06
  const goalH = pitchRect.h * 0.22
  const boxW = pitchRect.w * 0.08
  const boxH = pitchRect.h * 0.28
  const leftX = pitchRect.x
  const rightX = pitchRect.x + pitchRect.w
  const penY = pitchRect.y + (pitchRect.h - penH) / 2
  const boxY = pitchRect.y + (pitchRect.h - boxH) / 2

  ctx.strokeRect(leftX, penY, penW, penH)
  ctx.strokeRect(rightX - penW, penY, penW, penH)

  ctx.strokeRect(leftX, boxY, boxW, boxH)
  ctx.strokeRect(rightX - boxW, boxY, boxW, boxH)

  const goalY = pitchRect.y + (pitchRect.h - goalH) / 2
  ctx.strokeRect(leftX - goalW * 0.35, goalY, goalW, goalH)
  ctx.strokeRect(rightX - goalW * 0.65, goalY, goalW, goalH)

  const penSpotOffset = penW * 0.62
  ctx.fillStyle = 'rgba(255,255,255,0.62)'
  ctx.beginPath()
  ctx.arc(leftX + penSpotOffset, centerY, lineW * 1.2, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(rightX - penSpotOffset, centerY, lineW * 1.2, 0, Math.PI * 2)
  ctx.fill()

  const arcR = centerR
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'
  ctx.beginPath()
  ctx.arc(leftX + penSpotOffset, centerY, arcR, -Math.PI / 3, Math.PI / 3)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(rightX - penSpotOffset, centerY, arcR, (Math.PI * 2) / 3, (Math.PI * 4) / 3)
  ctx.stroke()
}

