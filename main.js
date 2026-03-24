import { MODE_CONFIG, STORAGE_TACTIC_NAME_KEY, TOOL_CONFIG } from './config.js'
import { eraseArrowsAt, pxToPitchNormClamped, renderArrows } from './arrows.js'
import { createPlayers, nxnyToPx, pxToNxny } from './formation.js'
import { computePitchRect, drawPitch } from './pitch.js'
import { mountPlayers, positionPlayers, setSelectedPlayer } from './players.js'
import { clamp, debounce, getCssVarPx, getLocalPoint } from './utils.js'

function isInPitch(pitchRect, pt) {
  return (
    pt.x >= pitchRect.x &&
    pt.x <= pitchRect.x + pitchRect.w &&
    pt.y >= pitchRect.y &&
    pt.y <= pitchRect.y + pitchRect.h
  )
}

function main() {
  const pitchCanvas = document.getElementById('pitchCanvas')
  const drawCanvas = document.getElementById('drawCanvas')
  const boardContainer = document.getElementById('boardContainer')
  const playersLayer = document.getElementById('playersLayer')
  const statusText = document.getElementById('statusText')
  const tacticNameInput = document.getElementById('tacticName')
  const clearDrawBtn = document.getElementById('clearDraw')
  const modeBtns = Array.from(document.querySelectorAll('[data-mode]'))
  const toolBtns = Array.from(document.querySelectorAll('[data-tool]'))

  const state = {
    mode: '11',
    tool: 'arrow',
    selectedPlayerId: null,
    pitchRect: { x: 0, y: 0, w: 0, h: 0 },
    size: { w: 0, h: 0 },
    arrows: [],
    drawing: null,
    erasing: false,
    playerSize: getCssVarPx(playersLayer, '--player-size', 42),
    players: [],
  }

  function setStatus(extra) {
    const modeLabel = MODE_CONFIG[state.mode]?.label ?? ''
    const toolLabel = TOOL_CONFIG[state.tool]?.label ?? ''
    const base = `当前：${modeLabel}｜工具：${toolLabel}`
    statusText.textContent = extra ? `${base}｜${extra}` : base
  }

  function layoutAndRedraw() {
    const r = boardContainer.getBoundingClientRect()
    const w = Math.max(1, Math.round(r.width))
    const h = Math.max(1, Math.round(r.height))
    state.size = { w, h }

    const dpr = window.devicePixelRatio || 1
    for (const c of [pitchCanvas, drawCanvas]) {
      c.width = Math.round(w * dpr)
      c.height = Math.round(h * dpr)
      c.style.width = `${w}px`
      c.style.height = `${h}px`
    }

    state.pitchRect = computePitchRect(w, h, state.mode)
    const pctx = pitchCanvas.getContext('2d')
    if (pctx) {
      pctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      drawPitch(pctx, w, h, state.pitchRect)
    }
    renderArrows(drawCanvas, state.size, state.pitchRect, state.arrows, null)
    positionPlayers(playersLayer, state.players, state.pitchRect)
    setSelectedPlayer(playersLayer, state.selectedPlayerId)
  }

  function setActiveMode(mode) {
    state.mode = mode
    for (const b of modeBtns) {
      const isActive = b.getAttribute('data-mode') === mode
      b.classList.toggle('is-active', isActive)
      b.setAttribute('aria-selected', String(isActive))
    }

    state.arrows = []
    state.drawing = null
    state.erasing = false
    state.selectedPlayerId = null
    state.players = createPlayers(mode)

    mountPlayers(playersLayer, state.players, {
      onPointerDown: onPlayerPointerDown,
      onSelect: (id) => {
        state.selectedPlayerId = id
        setSelectedPlayer(playersLayer, id)
      },
    })

    layoutAndRedraw()
    setStatus('已重置阵型')
  }

  function setActiveTool(tool) {
    state.tool = tool
    for (const b of toolBtns) {
      const isActive = b.getAttribute('data-tool') === tool
      b.classList.toggle('is-active', isActive)
      b.setAttribute('aria-checked', String(isActive))
    }
    drawCanvas.style.cursor = tool === 'eraser' ? 'cell' : 'crosshair'
    setStatus(tool === 'eraser' ? '按下拖动可擦除箭头' : '按下拖动可绘制箭头')
  }

  function clampCenterToPitch(x, y, radius) {
    const minX = state.pitchRect.x + radius
    const maxX = state.pitchRect.x + state.pitchRect.w - radius
    const minY = state.pitchRect.y + radius
    const maxY = state.pitchRect.y + state.pitchRect.h - radius
    return { x: clamp(x, minX, maxX), y: clamp(y, minY, maxY) }
  }

  function onPlayerPointerDown(evt, el) {
    evt.preventDefault()
    evt.stopPropagation()
    const playerId = el.dataset.playerId
    state.selectedPlayerId = playerId
    setSelectedPlayer(playersLayer, playerId)

    const pointerId = evt.pointerId
    el.setPointerCapture(pointerId)
    el.classList.add('is-dragging')

    const p = state.players.find((x) => x.id === playerId)
    if (!p) return
    const startPt = getLocalPoint(evt, boardContainer)
    const curPx = nxnyToPx(state.pitchRect, p.nx, p.ny)
    const dx = startPt.x - curPx.x
    const dy = startPt.y - curPx.y
    const radius = state.playerSize / 2

    const onMove = (e) => {
      if (e.pointerId !== pointerId) return
      const pt = getLocalPoint(e, boardContainer)
      const rawX = pt.x - dx
      const rawY = pt.y - dy
      const clamped = clampCenterToPitch(rawX, rawY, radius)
      const norm = pxToNxny(state.pitchRect, clamped.x, clamped.y)
      p.nx = clamp(norm.nx, 0, 1)
      p.ny = clamp(norm.ny, 0, 1)
      el.style.left = `${clamped.x}px`
      el.style.top = `${clamped.y}px`
    }

    const onUp = (e) => {
      if (e.pointerId !== pointerId) return
      el.classList.remove('is-dragging')
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      setStatus()
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    setStatus('拖拽中')
  }

  function onDrawPointerDown(evt) {
    if (evt.button !== 0) return
    const pt = getLocalPoint(evt, boardContainer)
    if (!isInPitch(state.pitchRect, pt)) return
    const norm = pxToPitchNormClamped(state.pitchRect, pt)

    if (state.tool === 'arrow') {
      state.drawing = { start: norm, end: norm }
      renderArrows(drawCanvas, state.size, state.pitchRect, state.arrows, {
        nx1: norm.nx,
        ny1: norm.ny,
        nx2: norm.nx,
        ny2: norm.ny,
      })
      setStatus('绘制中')
      return
    }

    if (state.tool === 'eraser') {
      state.erasing = true
      const r = Math.max(12, Math.min(state.pitchRect.w, state.pitchRect.h) * 0.02)
      const next = eraseArrowsAt(state.arrows, state.pitchRect, norm, r)
      const changed = next.length !== state.arrows.length
      state.arrows = next
      if (changed) renderArrows(drawCanvas, state.size, state.pitchRect, state.arrows, null)
      setStatus(changed ? '已擦除' : '擦除中')
    }
  }

  function onDrawPointerMove(evt) {
    const pt = getLocalPoint(evt, boardContainer)
    const norm = pxToPitchNormClamped(state.pitchRect, pt)

    if (state.tool === 'arrow' && state.drawing) {
      state.drawing.end = norm
      renderArrows(drawCanvas, state.size, state.pitchRect, state.arrows, {
        nx1: state.drawing.start.nx,
        ny1: state.drawing.start.ny,
        nx2: norm.nx,
        ny2: norm.ny,
      })
      return
    }

    if (state.tool === 'eraser' && state.erasing) {
      const r = Math.max(12, Math.min(state.pitchRect.w, state.pitchRect.h) * 0.02)
      const next = eraseArrowsAt(state.arrows, state.pitchRect, norm, r)
      const changed = next.length !== state.arrows.length
      state.arrows = next
      if (changed) {
        renderArrows(drawCanvas, state.size, state.pitchRect, state.arrows, null)
        setStatus('已擦除')
      }
    }
  }

  function onDrawPointerUp() {
    if (state.tool === 'arrow' && state.drawing) {
      const s = state.drawing.start
      const e = state.drawing.end
      state.drawing = null
      const a = nxnyToPx(state.pitchRect, s.nx, s.ny)
      const b = nxnyToPx(state.pitchRect, e.nx, e.ny)
      if (Math.hypot(b.x - a.x, b.y - a.y) > 10) {
        state.arrows.push({ nx1: s.nx, ny1: s.ny, nx2: e.nx, ny2: e.ny })
      }
      renderArrows(drawCanvas, state.size, state.pitchRect, state.arrows, null)
      setStatus()
      return
    }

    if (state.tool === 'eraser' && state.erasing) {
      state.erasing = false
      setStatus()
    }
  }

  const writeName = debounce((v) => {
    try {
      window.localStorage.setItem(STORAGE_TACTIC_NAME_KEY, v)
    } catch {
      void 0
    }
  }, 250)

  tacticNameInput.addEventListener('input', (e) => {
    const v = String(e.target.value ?? '')
    writeName(v)
  })

  try {
    const saved = window.localStorage.getItem(STORAGE_TACTIC_NAME_KEY)
    if (saved != null) tacticNameInput.value = saved
  } catch {
    void 0
  }

  clearDrawBtn.addEventListener('click', () => {
    state.arrows = []
    state.drawing = null
    state.erasing = false
    renderArrows(drawCanvas, state.size, state.pitchRect, state.arrows, null)
    setStatus('已清空绘图')
  })

  for (const b of modeBtns) {
    b.addEventListener('click', () => setActiveMode(b.getAttribute('data-mode')))
  }

  for (const b of toolBtns) {
    b.addEventListener('click', () => setActiveTool(b.getAttribute('data-tool')))
  }

  drawCanvas.addEventListener('pointerdown', onDrawPointerDown)
  window.addEventListener('pointermove', onDrawPointerMove)
  window.addEventListener('pointerup', onDrawPointerUp)

  const ro = new ResizeObserver(() => layoutAndRedraw())
  ro.observe(boardContainer)

  setActiveMode('11')
  setActiveTool('arrow')
  setStatus('拖拽球员可摆位')
}

main()

