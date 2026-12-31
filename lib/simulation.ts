import type { Pos } from './atlas'
export type Town = { name: string; pos: Pos }
export type Game = {
  origin: Town
  name: string
  start: number
  year: number
  seed: number
  rng: number
  turn: number
  towns: Town[]
  population: number
  migration: number
  food: number
  water: number
  health: number
  learning: number
  roads: number
  industry: number
  tech: number
  trade: number
  defence: number
  forest: number
  stability: number
  tax: number
  treasury: number
  trust: number
  influence: number
  allied: boolean
  farm: number
  ports: number
  rail: number
  log: string[]
}
const limit = (v: number) => Math.max(0, Math.min(100, Math.round(v)))
export function start(name: string, origin: Town, year: number, seed: number): Game {
  return {
    origin,
    name,
    start: year,
    year,
    seed,
    rng: seed >>> 0,
    turn: 0,
    towns: [origin],
    population: 12000,
    migration: 0,
    food: 52,
    water: 64,
    health: 44,
    learning: 25,
    roads: 15,
    industry: 10,
    tech: 10,
    trade: 10,
    defence: 24,
    forest: 76,
    stability: 66,
    tax: 12,
    treasury: 180,
    trust: 32,
    influence: 25,
    allied: false,
    farm: 43,
    ports: 0,
    rail: 0,
    log: ['Founded ' + origin.name + '. All starting values are fictional.'],
  }
}
export const projects = {
  farm: ['Expand farms', 25, 'Farm capacity +12, woodland −5'],
  water: ['Store water', 30, 'Water +20'],
  health: ['Fund care', 28, 'Health +14'],
  learning: ['Teach literacy', 24, 'Learning +14'],
  roads: ['Build roads', 30, 'Road access +15, trade +4'],
  tech: ['Research', 32, 'Technology +15'],
  industry: ['Build workshops', 30, 'Production +16, woodland −4'],
  ports: ['Build port', 45, 'Coastal town required. Trade +18'],
  rail: ['Lay rail', 55, 'From 1853. Road access +20, trade +14'],
  trade: ['Open market', 22, 'Trade +10, trust +4'],
  trust: ['Send envoys', 20, 'Trust +20'],
  allied: ['Form alliance', 30, 'Requires 60 trust. Improves trade and security'],
  defence: ['Organize defence', 25, 'Defence +18'],
  influence: ['Contest influence', 32, 'Risk stability and trust to gain regional influence'],
  forest: ['Restore woodland', 20, 'Woodland +15'],
  town: ['Settle a town', 50, 'Choose another settlement on the map'],
} as const
export type Project = keyof typeof projects
export type Order =
  { type: 'step' } | { type: 'tax'; value: number } | { type: 'build'; key: Project; town?: Town }
export const coastal = [
  'Mumbai',
  'Chennai',
  'Kochi',
  'Visakhapatnam',
  'Panaji',
  'Kolkata',
  'Puducherry',
  'Kavaratti',
  'Sri Vijaya Puram',
  'Mangaluru',
  'Thiruvananthapuram',
]
export function blocked(g: Game, k: Project, t?: Town) {
  if (g.year >= 2100) return 'Scenario finished'
  if (g.treasury < projects[k][1]) return 'Insufficient funds'
  if (k === 'rail' && g.year < 1853) return 'Available from 1853'
  if (k === 'ports' && g.ports >= g.towns.filter((c) => coastal.includes(c.name)).length)
    return 'Settle an eligible coastal town first'
  if (k === 'allied' && (g.trust < 60 || g.allied)) return g.allied ? 'Already allied' : 'Requires 60 trust'
  if (k === 'town' && (!t || g.towns.some((c) => c.name === t.name))) return 'Pick another city'
  if (k !== 'town' && k !== 'allied' && k !== 'ports' && k !== 'rail' && g[k] >= 100) return 'At capacity'
  if (k === 'rail' && g.rail >= g.towns.length) return 'One rail link per town'
}
export const indicators = (g: Game) => ({
  jobs: limit(30 + g.industry * 0.36 + g.trade * 0.24 + g.farm * 0.22),
  urban: limit(8 + g.towns.length * 4 + g.industry * 0.28 + g.roads * 0.25),
  income: Math.floor((g.population / 10000) * g.tax * (0.5 + g.trade / 100 + g.industry / 140)),
  upkeep: Math.ceil((g.defence + g.health + g.roads + g.learning) / 36 + g.towns.length * 2),
})
function random(g: Game) {
  g.rng = (Math.imul(g.rng, 1664525) + 1013904223) >>> 0
  return g.rng / 4294967296
}
function log(g: Game, text: string) {
  g.log = [text, ...g.log].slice(0, 6)
}
export function apply(previous: Game, order: Order): Game {
  if (previous.year >= 2100) return previous
  const g = { ...previous }
  if (order.type === 'tax') {
    g.tax = Math.max(4, Math.min(30, Math.round(order.value)))
    return g
  }
  if (order.type === 'build') {
    const k = order.key
    if (blocked(g, k, order.town)) return previous
    g.treasury -= projects[k][1]
    let note = projects[k][0]
    switch (k) {
      case 'town':
        g.towns = [...g.towns, order.town!]
        g.migration = 350
        g.population += 350
        g.influence = limit(g.influence + 5)
        g.water = limit(g.water - 5)
        log(g, 'Settled ' + order.town!.name)
        return g
      case 'farm':
        g.farm = limit(g.farm + 12)
        g.forest = limit(g.forest - 5)
        break
      case 'industry':
        g.industry = limit(g.industry + 16)
        g.forest = limit(g.forest - 4)
        break
      case 'roads':
        g.roads = limit(g.roads + 15)
        g.trade = limit(g.trade + 4)
        break
      case 'ports':
        g.ports++
        g.trade = limit(g.trade + 18)
        break
      case 'rail':
        g.rail++
        g.roads = limit(g.roads + 20)
        g.trade = limit(g.trade + 14)
        break
      case 'trade':
        g.trade = limit(g.trade + 10)
        g.trust = limit(g.trust + 4)
        break
      case 'allied':
        g.allied = true
        g.trade = limit(g.trade + 12)
        break
      case 'influence': {
        const won = random(g) < 0.2 + g.defence * 0.005 + g.stability * 0.002 + (g.allied ? 0.1 : 0)
        g.influence = limit(g.influence + (won ? 14 : -9))
        g.stability = limit(g.stability - (won ? 4 : 14))
        g.trust = limit(g.trust - 10)
        if (g.trust < 35) g.allied = false
        log(
          g,
          won
            ? 'Regional influence rose. Neighbours lost trust.'
            : 'Rival pressure reduced influence and stability.'
        )
        return g
      }
      default:
        g[k] = limit(
          g[k] +
            ({ forest: 15, water: 20, tech: 15, health: 14, learning: 14, defence: 18, trust: 20 } as const)[
              k
            ]
        )
    }
    log(g, note + ' · −' + projects[k][1] + ' treasury')
    return g
  }
  g.turn++
  g.year = g.year === -1 ? 1 : g.year + 1
  const { jobs, income, upkeep } = indicators(g)
  const rain = Math.floor(random(g) * 17) - 8
  g.water = limit(g.water + rain + g.forest * 0.05 - g.farm * 0.045 - g.industry * 0.025 - g.towns.length)
  g.food = limit(g.farm * 0.77 + g.water * 0.43 + g.tech * 0.15 + g.trade * 0.1 - g.population / 1150)
  const welfare = (g.food + g.water + g.health + jobs) / 4
  g.migration = Math.round(((welfare + g.stability * 0.35 - 64) * g.population) / 4600)
  g.population = Math.max(100, Math.round(g.population * (1 + (welfare - 43) / 2100) + g.migration))
  g.treasury += income - upkeep
  g.stability = limit(
    g.stability + (welfare - 49) * 0.18 + (14 - g.tax) * 0.34 + (g.allied ? 1 : 0) - (g.treasury < 0 ? 5 : 0)
  )
  g.tech = limit(g.tech + g.learning / 80)
  g.trade = limit(g.trade + (g.roads + g.trust - 90) / 60 + (g.allied ? 1 : 0))
  g.influence = limit(g.influence + (g.stability + g.defence - 85) / 60)
  log(
    g,
    (rain <= -5 ? 'Dry year' : rain >= 5 ? 'Wet year' : 'Normal rain') +
      ' · treasury ' +
      (income >= upkeep ? '+' : '') +
      (income - upkeep) +
      ' · net migration ' +
      g.migration
  )
  return g
}
