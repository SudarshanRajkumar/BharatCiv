import { useEffect, useRef, useState } from 'react'
import { get, set } from 'idb-keyval'
import { RotateCcw, Save, FolderOpen, Play, Pause, StepForward } from 'lucide-react'
import { useAtlas } from '../lib/store'
import { current, fmt, defaults } from '../lib/atlas'
import {
  apply,
  blocked,
  indicators,
  projects,
  start,
  coastal,
  type Project,
  type Game,
  type Order,
} from '../lib/simulation'

const saveKey = 'bharatciv:1'
export default function Simulation() {
  const { game: g, places, year, patch, playing, speed, selected } = useAtlas()
  const [from, setFrom] = useState(Math.min(year, 2099)),
    [realm, setRealm] = useState('River League'),
    [origin, setOrigin] = useState(0),
    [seed, setSeed] = useState(42),
    [notice, setNotice] = useState('')
  const worker = useRef<Worker | null>(null),
    busy = useRef(false)
  const town = selected?.type === 'city' ? { name: selected.name, pos: selected.pos } : undefined
  const update = (game: Game) => {
    patch({ game, playing: game.year < 2100 && useAtlas.getState().playing })
    busy.current = false
  }
  useEffect(() => {
    try {
      const w = new Worker(new URL('../lib/engine.worker.ts', import.meta.url))
      worker.current = w
      w.onmessage = (e) => {
        if (busy.current) update(e.data)
      }
      w.onerror = () => {
        w.terminate()
        worker.current = null
        busy.current = false
      }
      return () => {
        w.terminate()
        worker.current = null
      }
    } catch {
      worker.current = null
    }
  }, [])
  function order(order: Order) {
    const game = useAtlas.getState().game
    if (!game || busy.current) return
    setNotice('')
    if (worker.current && order.type === 'step') {
      busy.current = true
      worker.current.postMessage({ game, order })
    } else update(apply(game, order))
  }
  useEffect(() => {
    if (!g || !playing) return
    const t = setInterval(() => order({ type: 'step' }), 1300 / speed)
    return () => clearInterval(t)
  }, [playing, speed, !!g])
  const begin = (game: Game) => {
    busy.current = false
    patch({
      game,
      selected: undefined,
      playing: false,
      compare: undefined,
      focus: { pos: game.origin.pos, zoom: 5 },
      layers: { ...defaults, borders: game.start < 1947 ? 0 : 100 },
    })
    setNotice('')
  }
  async function restore() {
    try {
      const data = await get<Game>(saveKey)
      if (data && Array.isArray(data.towns) && data.origin) {
        begin(data)
        setNotice('Loaded local save.')
      } else setNotice('No game has been saved on this device.')
    } catch {
      setNotice('Browser storage is unavailable.')
    }
  }
  const load = (
    <button className="action" onClick={restore}>
      <FolderOpen />
      Load
    </button>
  )
  if (!g) {
    const choice = places[origin]
    return (
      <>
        <p className="note">
          Fictional sandbox. Choose a starting date and a home settlement. The modern place names are
          geographic references.
        </p>
        <h3>Starting year</h3>
        <input
          aria-label="Starting year"
          className="full"
          type="number"
          min={-3000}
          max={2099}
          value={from}
          onChange={(e) => setFrom(+e.target.value)}
        />
        <small>Use negative numbers for BCE. No year zero.</small>
        <h3>Choose a polity or name your own</h3>
        <div className="chips">
          {current(from).map((p) => (
            <button
              key={p.name}
              onClick={() => {
                setRealm(p.name)
                let closest = 0,
                  best = Infinity
                places.forEach((a, i) => {
                  const d = Math.hypot(a[1] - p.pos[0], a[2] - p.pos[1])
                  if (d < best) {
                    closest = i
                    best = d
                  }
                })
                setOrigin(closest)
              }}
            >
              {p.name}
            </button>
          ))}
        </div>
        <input
          className="full"
          aria-label="Civilization name"
          value={realm}
          maxLength={52}
          onChange={(e) => setRealm(e.target.value)}
        />
        <h3>Home settlement</h3>
        <select
          className="full"
          aria-label="Home settlement"
          value={origin}
          onChange={(e) => setOrigin(+e.target.value)}
        >
          {places.slice(0, 130).map((a, i) => (
            <option key={a[4]} value={i}>
              {a[0]} · {a[3]}
            </option>
          ))}
          {origin >= 130 && choice && <option value={origin}>{choice[0]}</option>}
        </select>
        <h3>Random seed</h3>
        <input
          aria-label="Random seed"
          className="full"
          type="number"
          value={seed}
          onChange={(e) => setSeed(+e.target.value)}
        />
        <div className="row">
          <button
            className="action"
            disabled={
              !choice ||
              !realm.trim() ||
              !Number.isInteger(from) ||
              !from ||
              from < -3000 ||
              from > 2099 ||
              !Number.isSafeInteger(seed)
            }
            onClick={() => begin(start(realm, { name: choice[0], pos: [choice[1], choice[2]] }, from, seed))}
          >
            Start simulation
          </button>
          {load}
        </div>
        <p role="status">{notice}</p>
      </>
    )
  }
  const { jobs, urban, income, upkeep } = indicators(g)
  const metrics = {
    Population: g.population.toLocaleString('en-IN'),
    Treasury: g.treasury,
    Food: g.food,
    Water: g.water,
    Trade: g.trade,
    Stability: g.stability,
    Influence: g.influence,
    Trust: g.trust,
  }
  const secondary = {
    Health: g.health,
    Education: g.learning,
    Technology: g.tech,
    Roads: g.roads,
    Industry: g.industry,
    Woodland: g.forest,
    Farming: g.farm,
    Defence: g.defence,
    Jobs: jobs,
    Urbanization: urban,
    Ports: g.ports,
    'Rail links': g.rail,
  }
  const stats = (obj: Record<string, number | string>) => (
    <div className="metrics">
      {Object.entries(obj).map(([n, v]) => (
        <div key={n}>
          {n}
          <b>{v}</b>
        </div>
      ))}
    </div>
  )
  return (
    <>
      <div className="eyebrow">
        Fictional · {fmt(g.year)} · Turn {g.turn}
      </div>
      <h2>{g.name}</h2>
      <div className="row">
        <button className="action" disabled={g.year >= 2100} onClick={() => patch({ playing: !playing })}>
          {playing ? <Pause /> : <Play />}
          {playing ? 'Pause' : 'Play'}
        </button>
        <button className="action" disabled={g.year >= 2100} onClick={() => order({ type: 'step' })}>
          <StepForward />
          Next year
        </button>
        <button className="action" onClick={() => patch({ speed: speed === 4 ? 1 : speed * 2 })}>
          {speed}×
        </button>
      </div>
      <p role="status" className="note">
        {notice || g.log[0]}
      </p>
      <div className="row">
        <button
          className="action"
          onClick={async () => {
            patch({ playing: false })
            try {
              await set(saveKey, g)
              setNotice('Saved locally · ' + fmt(g.year))
            } catch {
              setNotice('Cannot access browser storage.')
            }
          }}
        >
          <Save />
          Save
        </button>
        {load}
        <button className="action" onClick={() => begin(start(g.name, g.origin, g.start, g.seed))}>
          <RotateCcw />
          Reset
        </button>
      </div>
      {stats(metrics)}
      <details>
        <summary>Society & resources</summary>
        {stats(secondary)}
        <p>
          Net migration {g.migration}.{' '}
          {g.allied ? 'Allied with the neighbouring league.' : 'No formal alliance.'}
        </p>
      </details>
      <h3>Tax rate · {g.tax}%</h3>
      <input
        aria-label="Tax rate"
        type="range"
        min="4"
        max="30"
        value={g.tax}
        onChange={(e) => order({ type: 'tax', value: +e.target.value })}
      />
      <p>
        Income {income} · Upkeep {upkeep} per year
      </p>
      <h3>Settlements · {g.towns.length}</h3>
      <div className="chips">
        {g.towns.map((t) => (
          <button key={t.name} onClick={() => patch({ focus: { pos: t.pos, zoom: 6 } })}>
            {t.name}
          </button>
        ))}
      </div>
      <p>{town ? 'Selected ' + town.name : 'Search or select a city to settle it.'}</p>
      <h3>Projects & policy</h3>
      {(Object.keys(projects) as Project[])
        .sort((a, b) => Number(b === 'town') - Number(a === 'town'))
        .map((k) => {
          const [name, cost, effect] = projects[k],
            reason = blocked(g, k, town)
          return (
            <button
              className="listrow"
              key={k}
              disabled={!!reason}
              onClick={() => order({ type: 'build', key: k, town })}
            >
              <span>
                <b>{name}</b>
                <small>{reason || effect}</small>
              </span>
              <b>{cost}</b>
            </button>
          )
        })}
      <details>
        <summary>How the model works</summary>
        <p>
          Seed {g.seed}. Each year, rainfall, farms, industry and woodland change water supply. Food depends
          on water, farms, technology, trade and demand. Welfare drives births and migration. Higher taxes
          increase revenue but reduce stability.
        </p>
        <p>
          Indices range from 0 to 100. Circles show fictional influence and connections represent domestic
          trade. Ports are available at {coastal.join(', ')}.
        </p>
      </details>
      <h3>Turn log</h3>
      {g.log.map((t, i) => (
        <p key={i}>{t}</p>
      ))}
      <button
        className="action"
        onClick={() =>
          patch({
            game: undefined,
            year: 2026,
            layers: defaults,
            panel: 'overview',
            playing: false,
            selected: undefined,
            focus: { home: true },
          })
        }
      >
        Exit to historical replay
      </button>
    </>
  )
}
