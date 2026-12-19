import { game } from './battle'
import { $, options } from './quest'
export function devices(
  keys: Set<string>,
  press: (k: string) => void,
  look: (dx: number, dy: number) => void,
) {
  const pad = document.createElement('div')
  pad.id = 'touch'
  $('hud').append(pad)
  const stick = document.createElement('div')
  stick.id = 'stick'
  pad.append(stick)
  const controls: Record<string, string> = {
    KeyJ: 'Strike',
    KeyF: 'Cast',
    Space: 'Jump',
    KeyE: 'Use',
    KeyQ: 'Dodge',
    ShiftLeft: 'Run',
    KeyR: 'Lock',
    Digit1: 'Fire',
    Digit2: 'Water',
    Digit3: 'Bolt',
  }
  const release = (code: string) => {
    if (code !== 'KeyE') keys.delete(code)
  }
  for (const [code, name] of Object.entries(controls)) {
    const b = document.createElement('button')
    b.textContent = name
    pad.append(b)
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId)
      press(code)
    }
    b.onlostpointercapture = () => release(code)
  }
  const arrows = ['KeyA', 'KeyD', 'KeyW', 'KeyS']
  function direction(x: number, y: number) {
    ;[x < -0.23, x > 0.23, y < -0.23, y > 0.23].forEach((held, i) =>
      held ? keys.add(arrows[i]) : keys.delete(arrows[i]),
    )
  }
  stick.onpointerdown = (e) => {
    stick.setPointerCapture(e.pointerId)
    steer(e)
  }
  function steer(e: PointerEvent) {
    const r = stick.getBoundingClientRect(),
      x = (e.clientX - r.left) / r.width - 0.5,
      y = (e.clientY - r.top) / r.height - 0.5
    direction(x * 2, y * 2)
    stick.style.setProperty('--x', Math.max(-34, Math.min(34, x * 80)) + 'px')
    stick.style.setProperty('--y', Math.max(-34, Math.min(34, y * 80)) + 'px')
  }
  stick.onpointermove = (e) => {
    if (stick.hasPointerCapture(e.pointerId)) steer(e)
  }
  stick.onlostpointercapture = () => {
    direction(0, 0)
    stick.style.cssText = ''
  }
  window.addEventListener('pointermove', (e) => {
    if (
      e.pointerType === 'touch' &&
      e.target instanceof HTMLCanvasElement &&
      game.started &&
      !game.paused
    )
      look(
        e.movementX * 0.006 * options.sensitivity,
        e.movementY * 0.006 * options.sensitivity,
      )
  })
  let prev: boolean[] = [],
    active = false,
    axis = false,
    nav = 0
  return (dt: number) => {
    const g = navigator.getGamepads?.()[0]
    if (!g) {
      if (active) {
        keys.clear()
        active = false
      }
      return
    }
    active = true
    const [x, y, rx, ry] = g.axes
    if (!game.paused && game.started) {
      if (axis || Math.hypot(x, y) > 0.22) direction(x, y)
      axis = Math.hypot(x, y) > 0.22
      look(
        (Math.abs(rx) > 0.16 ? rx : 0) * dt * 2.7 * options.sensitivity,
        (Math.abs(ry) > 0.16 ? ry : 0) * dt * 2 * options.sensitivity,
      )
    }
    const actions = [
      'Space',
      'KeyQ',
      'KeyJ',
      'KeyF',
      'KeyR',
      'ShiftLeft',
      'KeyE',
      'KeyF',
      'KeyM',
      'Escape',
      '',
      '',
      'Digit1',
      'Digit2',
      'Digit3',
      'KeyE',
    ]
    g.buttons.forEach(({ pressed }, i) => {
      if (pressed && !prev[i]) {
        if (game.paused && [12, 13, 0].includes(i)) {
          const items = Array.from($('sheet').querySelectorAll('button'))
          if (i === 0) items[nav % items.length]?.click()
          else {
            nav = (nav + items.length + (i === 12 ? -1 : 1)) % items.length
            items[nav]?.focus()
          }
        } else if (i === 0 && !game.started) $('begin').click()
        else if (actions[i]) press(actions[i])
      }
      if (!pressed && prev[i]) release(actions[i])
      prev[i] = pressed
    })
  }
}
