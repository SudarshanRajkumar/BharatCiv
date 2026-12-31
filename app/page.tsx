'use client'
import { useEffect, useState } from 'react'
import AtlasMap from '../components/Map'
import Header from '../components/Header'
import PanelView from '../components/Panel'
import { Timeline, TimeBadge } from '../components/Timeline'
import { useAtlas } from '../lib/store'
import { type Entry, type Place } from '../lib/atlas'
export default function Page() {
  const { light, patch, open, game, panel } = useAtlas()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let alive = true
    Promise.all(['/geo/places.json', '/geo/waterways.json'].map((url) => fetch(url).then((r) => r.json())))
      .then(([places, water]) => {
        if (alive)
          patch({
            places: places as Place[],
            waterways: water.map(([name, x, y]: [string, number, number]): Entry => ({
              name,
              pos: [x, y],
              type: 'river',
              hint: 'River · representative point',
            })),
          })
      })
      .catch(() => setFailed(true))
    return () => {
      alive = false
    }
  }, [patch])
  return (
    <main className={(light ? 'light ' : '') + (game ? 'playing ' : '') + 'view-' + panel}>
      <AtlasMap />
      <Header />
      <TimeBadge />
      <PanelView />
      <Timeline />
      {failed && (
        <button className="loading glass" onClick={() => location.reload()}>
          Place index unavailable · Retry
        </button>
      )}
      <button className="credit" onClick={() => open('sources')}>
        Natural Earth · GeoNames · Mapzen
      </button>
    </main>
  )
}
