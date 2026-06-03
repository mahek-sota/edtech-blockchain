// Wires each Intermediate lesson id (from content/tracks.ts) to its component.
// Mirrors the Beginner track's map so TrackPage can render either identically.

import { KeysAddressesLesson } from './KeysAddressesLesson'
import { SignaturesLesson } from './SignaturesLesson'
import { MerkleTreeLesson } from './MerkleTreeLesson'
import { TransactionsLesson } from './TransactionsLesson'

export const intermediateLessons: Record<string, () => JSX.Element> = {
  keys: KeysAddressesLesson,
  signatures: SignaturesLesson,
  merkle: MerkleTreeLesson,
  transactions: TransactionsLesson,
}
