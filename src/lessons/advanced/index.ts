// Wires each Advanced lesson id (from content/tracks.ts) to its component.
// Same shape as the Beginner and Intermediate maps.

import { ForksLesson } from './ForksLesson'
import { MiningEconomicsLesson } from './MiningEconomicsLesson'
import { ProofOfStakeLesson } from './ProofOfStakeLesson'
import { SmartContractsLesson } from './SmartContractsLesson'

export const advancedLessons: Record<string, () => JSX.Element> = {
  forks: ForksLesson,
  'mining-economics': MiningEconomicsLesson,
  'proof-of-stake': ProofOfStakeLesson,
  'smart-contracts': SmartContractsLesson,
}
