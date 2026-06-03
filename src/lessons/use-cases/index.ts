// Wires each Use Cases lesson id (from content/tracks.ts) to its component.
// Same shape as the other track maps.

import { PaymentsLesson } from './PaymentsLesson'
import { SupplyChainLesson } from './SupplyChainLesson'
import { IdentityLesson } from './IdentityLesson'
import { TokenizationLesson } from './TokenizationLesson'

export const useCasesLessons: Record<string, () => JSX.Element> = {
  payments: PaymentsLesson,
  'supply-chain': SupplyChainLesson,
  identity: IdentityLesson,
  tokenization: TokenizationLesson,
}
