// Single source of truth for the information architecture: which tracks exist,
// which lessons sit in each, and their order. Nav, pages and progress all read
// from here so adding an Intermediate lesson later is a one-line change.

import type { TrackId } from '../store/progress'

export interface LessonMeta {
  id: string
  title: string
  blurb: string
}

export interface TrackMeta {
  id: TrackId
  label: string
  path: string
  tagline: string
  lessons: LessonMeta[]
  available: boolean
}

export const TRACKS: TrackMeta[] = [
  {
    id: 'beginner',
    label: 'Beginner',
    path: '/beginner',
    tagline: 'Hashes, blocks, chains and consensus - from zero.',
    available: true,
    lessons: [
      {
        id: 'hashing',
        title: 'Hashing',
        blurb: 'Watch one keystroke scramble an entire SHA-256 fingerprint.',
      },
      {
        id: 'block',
        title: 'A Block',
        blurb: 'Mine a real nonce until the hash starts with enough zeros.',
      },
      {
        id: 'blockchain',
        title: 'The Blockchain',
        blurb: 'Link four blocks - tamper with one and watch the rest fall.',
      },
      {
        id: 'distributed-ledger',
        title: 'Distributed Ledger',
        blurb: 'Replicate the chain across peers and break consensus.',
      },
    ],
  },
  {
    id: 'intermediate',
    label: 'Intermediate',
    path: '/intermediate',
    tagline: 'Keys, signatures, Merkle trees and transactions.',
    available: true,
    lessons: [
      {
        id: 'keys',
        title: 'Keys & Addresses',
        blurb: 'Derive a real public key and address from one secret number.',
      },
      {
        id: 'signatures',
        title: 'Digital Signatures',
        blurb: 'Sign a message, then tamper it and watch verification flip.',
      },
      {
        id: 'merkle',
        title: 'Merkle Trees',
        blurb: 'Fingerprint many transactions and prove one belongs.',
      },
      {
        id: 'transactions',
        title: 'Transactions',
        blurb: 'Spend whole outputs and get change, the UTXO way.',
      },
    ],
  },
  {
    id: 'advanced',
    label: 'Advanced',
    path: '/advanced',
    tagline: 'Forks, mining economics, and alternative consensus.',
    available: true,
    lessons: [
      {
        id: 'forks',
        title: 'Forks & Reorgs',
        blurb: 'Race two branches and watch the longest chain win.',
      },
      {
        id: 'mining-economics',
        title: 'Mining Economics',
        blurb: 'Move hash rate and watch difficulty retarget block time.',
      },
      {
        id: 'proof-of-stake',
        title: 'Proof of Stake',
        blurb: 'Stake, finality and slashing instead of burning energy.',
      },
      {
        id: 'smart-contracts',
        title: 'Smart Contracts',
        blurb: 'Step a stack VM instruction by instruction, metered by gas.',
      },
    ],
  },
  {
    id: 'use-cases',
    label: 'Use Cases',
    path: '/use-cases',
    tagline: 'Where this actually gets used in the real world.',
    available: true,
    lessons: [
      {
        id: 'payments',
        title: 'Payments & Settlement',
        blurb: 'Race a bank wire against on-chain settlement.',
      },
      {
        id: 'supply-chain',
        title: 'Supply-chain Provenance',
        blurb: 'Hash a custody trail and catch a tampered record.',
      },
      {
        id: 'identity',
        title: 'Decentralized Identity',
        blurb: 'Issue, hold and verify a signed credential.',
      },
      {
        id: 'tokenization',
        title: 'Tokenization & NFTs',
        blurb: 'Mint a unique token and transfer its ownership.',
      },
    ],
  },
]

export function getTrack(id: TrackId): TrackMeta {
  return TRACKS.find((t) => t.id === id)!
}
