import { useLayoutEffect, useRef, type RefObject } from 'react'

/** A value that follows its goal without overshoot and turns smoothly when the goal changes on the way. */
type Follower = { lead: number; x: number; speed: number }
const still = (x: number): Follower => ({ lead: x, x, speed: 0 })
const follow = (f: Follower, goal: number, dt: number, pace: number) => {
  f.lead += (goal - f.lead) * (1 - Math.exp(-dt * pace * 1.6))
  f.speed += (pace * pace * (f.lead - f.x) - 2 * pace * f.speed) * dt
  f.x += f.speed * dt
}

/** The dot's radius in the units of its svg, and how far it goes from the middle of its row. Both stay inside the row. */
const RADIUS = 3
const WAY = 18

const ring = (y: number, r: number) => `M${-r} ${y}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0z`

/** A dot at rest. On the way a drop in the shape of a map pin: a round head with a small eye, and a point that always looks down. */
export function dropPath(head: number, tail: number, r: number) {
  if (r < 0.01) return ''
  const d = Math.min(2.7 * r, Math.abs(tail - head))
  if (d < 0.02) return ring(head, r)
  const thin = r * (1 - 0.86 * (1 - (1 - d / (2.7 * r)) ** 1.6))
  // On the way down the point goes first.
  const top = tail > head ? head : head - d - thin + r
  // The sides touch both circles, and bow out a little.
  const sin = (r - thin) / d
  const cos = Math.sqrt(1 - sin * sin)
  const [px, py, tx, ty] = [r * cos, top + r * sin, thin * cos, top + d + thin * sin]
  const bow = 0.1 * d * (1 - thin / r)
  const [mx, my] = [(px + tx) / 2 + bow * cos, (py + ty) / 2 + bow * sin]
  const eye = 0.4 * r * Math.min(1, Math.max(0, d / r - 0.5) / 1.2)
  return `M${px} ${py}Q${mx} ${my} ${tx} ${ty}A${thin} ${thin} 0 0 1 ${-tx} ${ty}Q${-mx} ${my} ${-px} ${py}A${r} ${r} 0 1 1 ${px} ${py}z${eye > 0.1 ? ring(top, eye) : ''}`
}

/**
 * Draws the dot of a menu in the row number `at` (-1: in none). Every `.nav-dot path` in the menu is the place of one row.
 * When `at` changes, the old dot flows towards the new row and the new one comes in from that side.
 */
export function useMenuDot(menu: RefObject<HTMLElement | null>, at: number) {
  const change = useRef<(at: number) => void>(undefined)
  const first = useRef(at)
  useLayoutEffect(() => {
    const paths = [...menu.current!.querySelectorAll('.nav-dot path')]
    let goal = first.current
    let frame = 0
    let last = 0
    const rest = () => paths.map((_, i) => ({ size: still(i === goal ? 1 : 0), head: still(0), tail: still(0), to: 0 }))
    let dots = rest()
    const draw = () => dots.forEach(({ size, head, tail }, i) => paths[i].setAttribute('d', dropPath(head.x, tail.x, RADIUS * Math.sqrt(Math.min(1, Math.max(0, size.x))))))
    const move = (dt: number) =>
      dots.forEach((dot, i) => {
        follow(dot.size, i === goal ? 1 : 0, dt, i === goal ? 9.5 : 7.5)
        follow(dot.head, dot.to, dt, 9)
        follow(dot.tail, dot.to, dt, 5.4)
      })
    const arrived = () => dots.every(({ size, tail }, i) => Math.abs((i === goal ? 1 : 0) - size.x) < 0.002 && Math.abs(size.speed) < 0.01 && (i !== goal || Math.abs(tail.x) < 0.02))
    const tick = (now: number) => {
      for (let left = Math.min(0.05, (now - last) / 1000); left > 0; left -= 0.008) move(Math.min(left, 0.008))
      last = now
      const done = arrived()
      if (done) dots = rest()
      draw()
      frame = done ? 0 : requestAnimationFrame(tick)
    }
    draw()
    change.current = (next) => {
      if (next === goal) return
      const side = goal < 0 || next < 0 ? 0 : Math.sign(next - goal)
      if (dots[goal]) dots[goal].to = side * WAY
      if (dots[next]) {
        if (dots[next].size.x < 0.03) Object.assign(dots[next], { head: still(-side * WAY), tail: still(-side * WAY) })
        dots[next].to = 0
      }
      goal = next
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        cancelAnimationFrame(frame)
        frame = 0
        dots = rest()
        draw()
      } else if (!frame) {
        last = performance.now()
        frame = requestAnimationFrame(tick)
      }
    }
    return () => cancelAnimationFrame(frame)
  }, [menu])
  useLayoutEffect(() => change.current?.(at), [at])
}
