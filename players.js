import { nxnyToPx } from './formation.js'

export function mountPlayers(playersLayer, players, { onPointerDown, onSelect }) {
  playersLayer.innerHTML = ''
  const frag = document.createDocumentFragment()

  for (const p of players) {
    const el = document.createElement('div')
    el.className = `player ${p.team === 'home' ? 'player--home' : 'player--away'}`
    el.textContent = String(p.number)
    el.dataset.playerId = p.id
    el.setAttribute('role', 'button')
    el.setAttribute('tabindex', '0')
    el.setAttribute('aria-label', `${p.team === 'home' ? '主队' : '客队'}球员 ${p.number}`)

    el.addEventListener('pointerdown', (evt) => onPointerDown(evt, el))
    el.addEventListener('click', () => onSelect(p.id))
    el.addEventListener('keydown', (evt) => {
      if (evt.key === 'Enter' || evt.key === ' ') {
        evt.preventDefault()
        onSelect(p.id)
      }
    })

    frag.appendChild(el)
  }

  playersLayer.appendChild(frag)
}

export function positionPlayers(playersLayer, players, pitchRect) {
  const nodes = Array.from(playersLayer.querySelectorAll('.player'))
  const byId = new Map(players.map((p) => [p.id, p]))
  for (const el of nodes) {
    const p = byId.get(el.dataset.playerId)
    if (!p) continue
    const pt = nxnyToPx(pitchRect, p.nx, p.ny)
    el.style.left = `${pt.x}px`
    el.style.top = `${pt.y}px`
  }
}

export function setSelectedPlayer(playersLayer, selectedId) {
  const nodes = Array.from(playersLayer.querySelectorAll('.player'))
  for (const el of nodes) {
    el.classList.toggle('is-selected', el.dataset.playerId === selectedId)
  }
}

