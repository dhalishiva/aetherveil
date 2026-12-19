import * as T from 'three/webgpu'
import {
  V,
  C,
  mesh,
  glow,
  pbr,
  PI,
  ground,
  height,
  rand,
  clamp,
  min,
  max,
  sin,
  cos,
  abs,
} from './land'
export const elements = ['Ember', 'Tide', 'Storm'],
  tints = ['#ff762d', '#4be1ff', '#ba8cff']
export const sites = [
  [220, 180],
  [-240, -125],
  [212, -211],
  [0, -156],
]
export const names = [
  'Briarhound',
  'Hollow Sentinel',
  'Stormwisp',
  'Rainbound Colossus',
]
export const burn = new V(9999, 0, 0)
export const game = {
  hp: 100,
  maxHp: 100,
  element: 0,
  power: 1,
  shards: 0,
  shrines: [false, false, false],
  won: false,
  started: false,
  paused: false,
  battle: false,
  cast: 0,
  slain: [] as number[],
  claimed: [] as number[],
  signal: '',
  notice: 0,
}
export const notify = (s: string, t = 3) => {
  game.signal = s
  game.notice = t
}
export const sound = (name: string) =>
  window.dispatchEvent(new CustomEvent('sound', { detail: name }))
function creature(
  scene: T.Scene,
  type: number,
  x: number,
  z: number,
  id: number,
) {
  const body = new T.Group()
  scene.add(body)
  body.position.set(x, ground(x, z), z)
  const metal = pbr('#35434b', 0.48, 0.24),
    stone = pbr('#8e826f'),
    bronze = pbr('#d18d4c', 0.3, 0.5),
    core = glow('#ff7336', 3)
  const limbs: T.Mesh[] = []
  function shard(
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const a = mesh(body, new T.DodecahedronGeometry(1, 0), m, x, y, z)
    a.scale.set(w, h, d)
    return a
  }
  if (type === 0) {
    shard(metal, 0, 0.81, 0, 0.44, 0.46, 0.93)
    shard(stone, 0, 1, -0.77, 0.39, 0.36, 0.48)
    for (const s of [-1, 1]) {
      shard(core, s * 0.17, 1.07, -1.13, 0.087, 0.05, 0.08)
      shard(bronze, s * 0.21, 1.32, -0.7, 0.115, 0.3, 0.096).rotation.x = 0.38
      for (const k of [-1, 1])
        limbs.push(shard(metal, s * 0.28, 0.41, k * 0.53, 0.14, 0.46, 0.17))
    }
    for (let i = 0; i < 4; i++)
      shard(bronze, 0, 1.18, i * 0.24 - 0.29, 0.12, 0.3, 0.115).rotation.x = 0.8
  } else if (type === 2) {
    shard(core, 0, 1.55, 0, 0.31, 0.56, 0.31)
    for (let i = 0; i < 3; i++)
      limbs.push(
        mesh(
          body,
          new T.TorusGeometry(0.55 + i * 0.13, 0.044, 5, 22),
          i === 1 ? metal : bronze,
          0,
          1.55,
        ),
      )
  } else {
    shard(metal, 0, 1.3, 0, 0.65, 0.72, 0.42)
    shard(stone, 0, 1.96, 0, 0.34, 0.4, 0.34)
    shard(core, 0, 2, -0.31, 0.27, 0.053, 0.09)
    shard(core, 0, 1.36, -0.38, 0.19, 0.26, 0.16)
    for (const s of [-1, 1]) {
      limb(s)
      function limb(s: number) {
        shard(metal, 0.31 * s, 0.52, 0, 0.24, 0.62, 0.26)
        shard(bronze, 0.74 * s, 1.68, 0, 0.4, 0.42, 0.45)
        limbs.push(shard(stone, 0.87 * s, 1.03, -0.12, 0.28, 0.57, 0.28))
      }
    }
    if (type === 3) {
      body.scale.setScalar(2.75)
      mesh(body, new T.TorusGeometry(1, 0.08, 6, 36), bronze, 0, 2.25, 0.3)
      for (let i = 0; i < 9; i++)
        shard(
          core,
          1.13 * cos((i * PI) / 8),
          2.25 + 1.13 * sin((i * PI) / 8),
          0.3,
          0.09,
          0.26,
          0.09,
        ).rotation.z = (i * PI) / 8 - PI / 2
    }
  }
  const hp = [70, 140, 64, 1250][type]
  const warning = mesh(
    scene,
    new T.RingGeometry(0.91, 1, 48).rotateX(-PI / 2),
    new T.MeshBasicMaterial({
      color: '#ff4d29',
      transparent: true,
      opacity: 0.87,
      side: T.DoubleSide,
    }),
  )
  warning.visible = false
  return {
    body,
    type,
    core,
    limbs,
    hp,
    total: hp,
    home: body.position.clone(),
    wind: 0,
    cool: 0,
    status: -1,
    remaining: 0,
    flash: 0,
    warning,
    id,
    phase: 1,
    aim: new V(),
  }
}
export function battle(scene: T.Scene, player: T.Group) {
  const pos = player.position
  const foes: ReturnType<typeof creature>[] = []
  function add(t: number, x: number, z: number) {
    foes.push(creature(scene, t, x, z, foes.length))
  }
  for (let i = 0; i < 3; i++) {
    const [x, z] = sites[i]
    for (let j = 0; j < 3; j++)
      add((i + j) % 3, x + sin(j * 2.1) * 13, z + cos(j * 2.1) * 13)
  }
  for (const [i, x, z] of [
    [0, 19, 133],
    [1, -188, 49],
    [2, 112, 23],
    [2, -85, -54],
    [0, 76, -184],
    [1, -34, -257],
    [0, 170, 116],
  ])
    add(i, x, z)
  add(3, ...(sites[3] as [number, number]))
  const pulse = mesh(
    scene,
    new T.TorusGeometry(1, 0.027, 5, 48),
    glow('#fff4cb', 2),
  )
  pulse.rotation.x = PI / 2
  const slash = mesh(
    player,
    new T.TorusGeometry(1.39, 0.042, 6, 40, 2.9),
    glow('#fff4cb', 3),
    0,
    1,
    -0.26,
  )
  slash.rotation.x = PI * 0.44
  const particles = new T.InstancedMesh(
    new T.OctahedronGeometry(0.093),
    glow('#ffffff', 3),
    64,
  )
  scene.add(particles)
  particles.frustumCulled = false
  const sparks = Array.from({ length: 64 }, () => new V()),
    origin = new V(),
    tmp = new T.Object3D()
  let age = 1,
    charge = 0,
    swing = 0,
    hit = 0,
    combo = 0,
    wait = 0,
    burnTime = 0,
    freeze = 0
  const fire = mesh(
    scene,
    new T.CircleGeometry(3.1, 30).rotateX(-PI / 2),
    new T.MeshBasicMaterial({
      color: '#371a0c',
      transparent: true,
      opacity: 0.75,
    }),
  )
  const flame = new T.InstancedMesh(
    new T.OctahedronGeometry(0.235),
    new T.MeshBasicMaterial({
      color: '#ff9b26',
      transparent: true,
      opacity: 0.64,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
    50,
  )
  scene.add(flame)
  flame.frustumCulled = false
  function burst(p: T.Vector3, c: string) {
    particles.material.color.set(c).multiplyScalar(2.4)
    pulse.material.color.copy(particles.material.color)
    origin.copy(p)
    age = 0
    sparks.forEach((v) =>
      v.set(rand() - 0.5, rand() * 0.8, rand() - 0.5).multiplyScalar(12),
    )
  }
  let locked: (typeof foes)[number] | undefined
  const active = (e: (typeof foes)[number]) =>
    e.hp > 0 &&
    !game.slain.includes(e.id) &&
    (e.type !== 3 || (game.shrines.every(Boolean) && !game.won))
  function nearest() {
    let best = 25,
      found
    for (const e of foes)
      if (active(e) && e.body.position.distanceTo(pos) < best) {
        found = e
        best = e.body.position.distanceTo(pos)
      }
    return found
  }
  function damage(e: (typeof foes)[number], amount: number) {
    if (e.hp <= 0) return
    e.hp -= amount * game.power
    e.flash = 0.23
    if (e.hp <= 0) {
      game.slain.push(e.id)
      game.shards++
      sound('chime')
      if (e.type === 3) {
        game.won = true
        notify('The Skywell opens. Rain returns to Vaelora.', 8)
      } else notify(names[e.type] + '  ·  +1 sky shard', 1.7)
    }
  }
  function strike(magic: boolean, strong = false) {
    const e = locked ?? nearest(),
      range = magic ? 20 : strong ? 5 : 3.65
    const point = pos
      .clone()
      .add(new V(0, 0, -(magic ? 5 : 1.5)).applyQuaternion(player.quaternion))
    if (e && pos.distanceTo(e.body.position) < range) {
      point.copy(e.body.position)
      player.rotation.y = Math.atan2(pos.x - point.x, pos.z - point.z)
    }
    point.y = ground(point.x, point.z)
    combo = wait > -0.7 ? (combo + 1) % 3 : 0
    swing = strong ? 0.61 : 0.39
    wait = magic ? 0.74 : strong ? 0.72 : 0.35
    const el = game.element
    if (magic) {
      game.cast++
      if (el === 0) {
        burn.copy(point)
        burnTime = 7
      }
      if (el === 1) burnTime = 0
    }
    burst(point.clone().add(new V(0, 0.82, 0)), magic ? tints[el] : '#ffde91')
    sound(magic ? 'cast' : 'cut')
    for (const f of foes) {
      if (!active(f)) continue
      const p = f.body.position,
        d = p.distanceTo(point)
      const chain =
        magic &&
        el === 2 &&
        (height(point.x, point.z) < 0.1 || e?.status === 1) &&
        d < 14 &&
        (height(p.x, p.z) < 0.1 || d < 7)
      if (!chain && (magic ? d > 3.6 : pos.distanceTo(p) > range)) continue
      let amt = magic ? 22 : strong ? 48 : [17, 21, 28][combo]
      if (magic) {
        if (f.status >= 0 && f.status !== el) {
          const sum = f.status + el
          amt += sum === 3 ? 30 : sum === 2 ? 42 : 26
          notify(['', 'Steam burst', 'Overload', 'Chain lightning'][sum], 1.25)
          if (f.type !== 3) {
            f.cool = 1.5
            f.wind = 0
          }
          f.status = -1
        } else {
          f.status = el
          f.remaining = 5
        }
      }
      damage(f, amt)
      freeze = 0.066
      sound('impact')
    }
  }
  return {
    foes,
    prepare() {
      charge = 0.001
    },
    cancel() {
      charge = 0
    },
    lock() {
      locked = locked ? undefined : nearest()
    },
    get lockTarget() {
      return locked?.body.position
    },
    tick(
      dt: number,
      t: number,
      keys: Set<string>,
      dodge: number,
      rain: boolean,
    ) {
      if (
        locked &&
        (!active(locked) || pos.distanceTo(locked.body.position) > 28)
      )
        locked = undefined
      game.notice -= dt
      wait -= dt
      hit = max(0, hit - dt)
      swing = max(0, swing - dt)
      age += dt
      freeze -= dt
      if (keys.has('KeyJ')) charge += dt
      if (!keys.has('KeyJ') && charge) {
        if (wait <= 0) strike(false, charge > 0.48)
        charge = 0
      }
      if (keys.has('KeyF') && wait <= 0) strike(true)
      slash.visible = swing > 0.06
      slash.rotation.z = PI * 0.05 + swing * 6
      slash.scale.setScalar(swing > 0.39 ? 1.7 : 1)
      particles.visible = pulse.visible = age < 0.53
      if (particles.visible) {
        pulse.position.copy(origin)
        pulse.scale.setScalar(age * 6)
        pulse.material.color.multiplyScalar(0.95)
        sparks.forEach((v, i) => {
          tmp.position.copy(origin).addScaledVector(v, age)
          tmp.position.y -= age * age * 10
          tmp.scale.setScalar(1 - age * 1.8)
          tmp.updateMatrix()
          particles.setMatrixAt(i, tmp.matrix)
        })
        particles.instanceMatrix.needsUpdate = true
      }
      burnTime -= dt * (rain ? 3 : 1)
      fire.visible = flame.visible = burnTime > 0 && burn.y > 0
      if (fire.visible) {
        fire.position.copy(burn)
        fire.position.y += 0.08
        for (let i = 0; i < 50; i++) {
          const x = burn.x + sin(i * 99) * 2.2,
            z = burn.z + cos(i * 70) * 2.25
          tmp.position.set(
            x,
            ground(x, z) + 0.12 + ((t * 1.3 + i * 0.45) % 1) * 0.56,
            z,
          )
          tmp.scale.set(0.57, 0.98 + 0.7 * sin(i + t * 12), 0.57)
          tmp.updateMatrix()
          flame.setMatrixAt(i, tmp.matrix)
          flame.setColorAt(i, new C(i % 3 ? '#ffb371' : '#ff5713'))
        }
        flame.instanceMatrix.needsUpdate = true
        if (flame.instanceColor) flame.instanceColor.needsUpdate = true
      } else burn.setScalar(9999)
      game.battle = false
      for (const e of foes) {
        const { body, type, limbs, warning } = e,
          p = body.position,
          d = p.distanceTo(pos)
        body.visible = active(e) && d < 125
        warning.visible = false
        if (!body.visible) {
          e.wind = 0
          continue
        }
        if (freeze > 0) {
          game.battle = true
          continue
        }
        e.flash -= dt
        e.cool -= dt
        e.remaining -= dt
        if (e.remaining <= 0) e.status = -1
        if (rain || p.y === 0) e.status = 1
        if (fire.visible && p.distanceTo(burn) < 3) damage(e, dt * 6)
        if (type === 3 && e.hp < e.total * 0.52 && e.phase === 1) {
          e.phase = 2
          notify('The guardian draws down the storm', 4)
          sound('impact')
        }
        e.core.color
          .set(
            e.flash > 0
              ? '#ffffff'
              : e.wind > 0
                ? '#ff2323'
                : e.phase === 2
                  ? '#ae68ff'
                  : '#ffad46',
          )
          .multiplyScalar(3)
        if (type === 2)
          limbs.forEach((l, i) => l.rotation.set(t + i, i * 2 + t * 0.6, 0))
        else
          limbs.forEach(
            (l, i) =>
              (l.rotation.x = e.wind > 0 ? 1.36 : 0.39 * sin(t * 7 + PI * i)),
          )
        body.rotation.z = max(0, e.flash) * 0.84
        if (d > (type === 3 ? 35 : 20)) {
          e.wind = 0
          continue
        }
        game.battle = true
        body.rotation.y = Math.atan2(p.x - pos.x, p.z - pos.z)
        const ranged = type === 2 || e.phase === 2,
          reach = ranged ? 17 : type === 3 ? 6 : type === 0 ? 5 : 3.3
        const radius = type === 3 ? 4.7 : type === 1 ? 3.15 : 2.2
        if (e.wind > 0) {
          warning.visible = true
          warning.position.copy(e.aim)
          warning.position.y += 0.31
          warning.scale.setScalar(radius)
          e.wind -= dt
          warning.material.opacity = 0.55 + 0.42 * cos(t * 18)
          if (e.wind <= 0) {
            if (type === 0) p.lerp(e.aim, 0.79)
            burst(e.aim, '#ff7347')
            sound('impact')
            if (pos.distanceTo(e.aim) < radius && dodge < 0.36 && hit <= 0) {
              game.hp -= type === 3 ? 29 : 14
              hit = 0.66
            }
            e.cool = e.phase === 2 ? 0.78 : 1.55
          }
        } else if (d < reach && e.cool <= 0) {
          e.aim.copy(type === 1 ? p : pos)
          e.aim.y = ground(e.aim.x, e.aim.z)
          e.wind = type === 0 ? 0.72 : 1.15
        } else if (d > reach * 0.66 && e.flash < 0)
          p.lerp(pos, (dt * (type === 0 ? 5 : 2.6)) / d)
        p.y = ground(p.x, p.z)
      }
      if (!game.battle) game.hp = min(game.maxHp, game.hp + dt * 3)
      if (game.hp <= 0) {
        pos.set(0, ground(0, 166), 166)
        game.hp = game.maxHp
        locked = undefined
        notify('The pass shelters you. Your discoveries remain.')
      }
      const target = locked ?? nearest()
      return {
        swing:
          freeze > 0
            ? 1
            : charge > 0.48
              ? -0.45
              : sin(min(1, swing / 0.44) * PI),
        hit,
        freeze: freeze > 0,
        target,
        locked: !!locked,
      }
    },
  }
}
