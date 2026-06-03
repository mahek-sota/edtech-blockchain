// Wires each Beginner lesson id (from content/tracks.ts) to its component.
// TrackPage renders the active one. Future tracks export an identical map.

import { HashingLesson } from './HashingLesson'
import { BlockLesson } from './BlockLesson'
import { BlockchainLesson } from './BlockchainLesson'
import { DistributedLedgerLesson } from './DistributedLedgerLesson'

export const beginnerLessons: Record<string, () => JSX.Element> = {
  hashing: HashingLesson,
  block: BlockLesson,
  blockchain: BlockchainLesson,
  'distributed-ledger': DistributedLedgerLesson,
}
