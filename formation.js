import { MODE_CONFIG } from './config.js'

export function formationNormalizedPoints(rows, direction) {
  const total = rows.reduce((a, b) => a + b, 0)
  const out = []

  const xLevelsBlue =
    total === 5
      ? [0.1, 0.35, 0.72]
      : total === 7
        ? [0.1, 0.3, 0.53, 0.74]
        : [0.08, 0.23, 0.48, 0.76]

  let rowIndex = 0
  let number = 1
  for (const count of rows) {
    const xBase = xLevelsBlue[rowIndex] ?? (0.1 + 0.2 * rowIndex)
    const x = direction === 'rtl' ? 1 - xBase : xBase
    const minY = 0.14
    const maxY = 0.86
    for (let i = 0; i < count; i += 1) {
      const t = count === 1 ? 0.5 : i / (count - 1)
      const y = minY + (maxY - minY) * t
      out.push({ number, nx: x, ny: y })
      number += 1
    }
    rowIndex += 1
  }

  return out
}

export function createPlayers(mode) {
  const cfg = MODE_CONFIG[mode]
  const homePts = formationNormalizedPoints(cfg.rows, 'ltr')
  const awayPts = formationNormalizedPoints(cfg.rows, 'rtl')
  const players = []
  for (const p of homePts) {
    players.push({ id: `home-${p.number}`, team: 'home', number: p.number, nx: p.nx, ny: p.ny })
  }
  for (const p of awayPts) {
    players.push({ id: `away-${p.number}`, team: 'away', number: p.number, nx: p.nx, ny: p.ny })
  }
  return players
}

export function nxnyToPx(pitchRect, nx, ny) {
  return {
    x: pitchRect.x + pitchRect.w * nx,
    y: pitchRect.y + pitchRect.h * ny,
  }
}

export function pxToNxny(pitchRect, x, y) {
  return {
    nx: (x - pitchRect.x) / pitchRect.w,
    ny: (y - pitchRect.y) / pitchRect.h,
  }
}

