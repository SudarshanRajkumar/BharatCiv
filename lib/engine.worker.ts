import { apply, type Game, type Order } from './simulation'
self.onmessage = ({ data }: { data: { game: Game; order: Order } }) =>
  self.postMessage(apply(data.game, data.order))
