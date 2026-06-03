// Real cryptography for the whole platform.
//
// Every hash shown to a learner is a genuine SHA-256, and every signature is a
// genuine secp256k1 ECDSA signature. Nothing here is faked - when an input
// changes, the output really recomputes. That truthfulness is the point of the
// app, so this module is the single source of crypto for every lesson.

import { sha256 } from '@noble/hashes/sha2'
import { ripemd160 } from '@noble/hashes/ripemd160'
import { utf8ToBytes, bytesToHex, hexToBytes } from '@noble/hashes/utils'
import { secp256k1 } from '@noble/curves/secp256k1'

/** SHA-256 of a UTF-8 string, returned as a lowercase hex string (64 chars). */
export function hashString(input: string): string {
  return bytesToHex(sha256(utf8ToBytes(input)))
}

/** SHA-256 of a string, returned as raw bytes (used when chaining hashes). */
export function hashBytes(input: string): Uint8Array {
  return sha256(utf8ToBytes(input))
}

/**
 * Canonical content string for a block. Hashing this gives the block's hash.
 * Keeping one definition guarantees every lesson hashes blocks identically.
 */
export function blockContent(parts: {
  index: number
  data: string
  prevHash: string
  nonce: number
}): string {
  return `${parts.index}|${parts.data}|${parts.prevHash}|${parts.nonce}`
}

/** Hash a block's contents. */
export function hashBlock(parts: {
  index: number
  data: string
  prevHash: string
  nonce: number
}): string {
  return hashString(blockContent(parts))
}

/** A hash "satisfies" a difficulty when it starts with N leading zero hex chars. */
export function meetsDifficulty(hash: string, difficulty: number): boolean {
  for (let i = 0; i < difficulty; i++) {
    if (hash[i] !== '0') return false
  }
  return true
}

export interface MineResult {
  nonce: number
  hash: string
  attempts: number
}

export interface MineOptions {
  index?: number
  prevHash?: string
  /** Cap iterations so the UI can never hang on an unrealistic difficulty. */
  maxAttempts?: number
  /** Called periodically so the UI can show live progress while searching. */
  onProgress?: (attempt: number, hash: string, nonce: number) => void
  /** How often (in attempts) onProgress fires. */
  progressEvery?: number
}

/**
 * Really mine a block: loop the nonce upward until the hash meets the
 * difficulty. This is genuine proof-of-work, just at a learner-friendly scale.
 *
 * Synchronous and CPU-bound by design - small difficulties resolve instantly.
 * For larger searches use {@link mineBlockAsync} so the UI can animate.
 */
export function mineBlock(
  data: string,
  difficulty: number,
  options: MineOptions = {},
): MineResult {
  const { index = 0, prevHash = '0'.repeat(64), maxAttempts = 5_000_000 } = options
  let nonce = 0
  let attempts = 0
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const hash = hashBlock({ index, data, prevHash, nonce })
    attempts++
    if (meetsDifficulty(hash, difficulty)) {
      return { nonce, hash, attempts }
    }
    if (attempts >= maxAttempts) {
      return { nonce, hash, attempts } // give up gracefully
    }
    nonce++
  }
}

/**
 * Async miner that yields to the event loop in chunks so the page stays
 * responsive and lessons can animate the attempt counter while it searches.
 * Returns a controller with the promise plus a cancel() handle.
 */
export function mineBlockAsync(
  data: string,
  difficulty: number,
  options: MineOptions = {},
): { promise: Promise<MineResult>; cancel: () => void } {
  const {
    index = 0,
    prevHash = '0'.repeat(64),
    maxAttempts = 5_000_000,
    onProgress,
    progressEvery = 800,
  } = options

  let cancelled = false
  const cancel = () => {
    cancelled = true
  }

  const promise = new Promise<MineResult>((resolve) => {
    let nonce = 0
    let attempts = 0
    let lastHash = ''

    const step = () => {
      if (cancelled) {
        resolve({ nonce, hash: lastHash, attempts })
        return
      }
      // Do a batch of work, then hand control back to the browser.
      const batch = 2_000
      for (let i = 0; i < batch; i++) {
        const hash = hashBlock({ index, data, prevHash, nonce })
        lastHash = hash
        attempts++
        if (meetsDifficulty(hash, difficulty)) {
          onProgress?.(attempts, hash, nonce)
          resolve({ nonce, hash, attempts })
          return
        }
        if (attempts >= maxAttempts) {
          resolve({ nonce, hash, attempts })
          return
        }
        if (attempts % progressEvery === 0) {
          onProgress?.(attempts, hash, nonce)
        }
        nonce++
      }
      // Schedule the next batch; setTimeout(0) keeps the UI thread free.
      setTimeout(step, 0)
    }

    step()
  })

  return { promise, cancel }
}

// ---------------------------------------------------------------------------
// Digital signatures (secp256k1 / ECDSA) - used by Intermediate+ lessons but
// part of the shared design system so every track signs identically.
// ---------------------------------------------------------------------------

export interface KeyPair {
  privateKey: string // hex
  publicKey: string // hex (compressed)
}

/** Generate a real secp256k1 keypair. */
export function generateKeyPair(): KeyPair {
  const priv = secp256k1.utils.randomPrivateKey()
  const pub = secp256k1.getPublicKey(priv, true)
  return { privateKey: bytesToHex(priv), publicKey: bytesToHex(pub) }
}

/** Derive the compressed public key (hex) from a private key, or null if invalid. */
export function publicKeyFromPrivate(privateKeyHex: string): string | null {
  try {
    return bytesToHex(secp256k1.getPublicKey(hexToBytes(privateKeyHex), true))
  } catch {
    return null
  }
}

// --- Addresses (Base58Check, exactly like a Bitcoin P2PKH address) ----------

const BASE58_ALPHABET =
  '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'

/** Encode raw bytes as Base58 (the alphabet Bitcoin uses, no 0/O/I/l). */
function base58encode(bytes: Uint8Array): string {
  let num = 0n
  for (const b of bytes) num = num * 256n + BigInt(b)
  let out = ''
  while (num > 0n) {
    out = BASE58_ALPHABET[Number(num % 58n)] + out
    num /= 58n
  }
  // Each leading zero byte is preserved as a leading '1'.
  for (let i = 0; i < bytes.length && bytes[i] === 0; i++) out = '1' + out
  return out
}

/** Base58Check: version byte + payload + 4-byte double-SHA256 checksum, base58'd. */
function base58check(version: number, payload: Uint8Array): string {
  const data = new Uint8Array(1 + payload.length)
  data[0] = version
  data.set(payload, 1)
  const checksum = sha256(sha256(data)).slice(0, 4)
  const full = new Uint8Array(data.length + 4)
  full.set(data)
  full.set(checksum, data.length)
  return base58encode(full)
}

/** RIPEMD160(SHA256(pubkey)) - the 20-byte "hash160" at the core of an address. */
export function hash160(publicKeyHex: string): string {
  return bytesToHex(ripemd160(sha256(hexToBytes(publicKeyHex))))
}

/**
 * Derive a real Bitcoin-style address from a compressed public key:
 * Base58Check(version 0x00, RIPEMD160(SHA256(pubkey))). Produces a "1..." address.
 */
export function deriveAddress(publicKeyHex: string): string {
  return base58check(0x00, ripemd160(sha256(hexToBytes(publicKeyHex))))
}

// --- Merkle trees -----------------------------------------------------------

/** Hash two child hashes into their parent: SHA-256 of the concatenated bytes. */
export function hashPair(left: string, right: string): string {
  return bytesToHex(sha256(hexToBytes(left + right)))
}

export interface MerkleTree {
  /** levels[0] = leaf hashes; each subsequent level is half the size; last = [root]. */
  levels: string[][]
  root: string
}

/**
 * Build a Merkle tree from leaf strings. Leaves are SHA-256'd, then combined
 * pairwise up to a single root. An odd node is paired with a copy of itself,
 * exactly as Bitcoin does.
 */
export function buildMerkleTree(leaves: string[]): MerkleTree {
  if (leaves.length === 0) return { levels: [[]], root: '' }
  let level = leaves.map((l) => hashString(l))
  const levels: string[][] = [level]
  while (level.length > 1) {
    const next: string[] = []
    for (let i = 0; i < level.length; i += 2) {
      const left = level[i]
      const right = i + 1 < level.length ? level[i + 1] : level[i]
      next.push(hashPair(left, right))
    }
    levels.push(next)
    level = next
  }
  return { levels, root: level[0] }
}

export interface MerkleStep {
  hash: string
  /** Which side the sibling sits on relative to the value being proven. */
  position: 'left' | 'right'
}

/** The sibling path that proves the leaf at `index` belongs to the tree. */
export function merkleProof(levels: string[][], index: number): MerkleStep[] {
  const proof: MerkleStep[] = []
  let idx = index
  for (let l = 0; l < levels.length - 1; l++) {
    const level = levels[l]
    const isRight = idx % 2 === 1
    const siblingIdx = isRight ? idx - 1 : idx + 1
    const sibling = siblingIdx < level.length ? level[siblingIdx] : level[idx]
    proof.push({ hash: sibling, position: isRight ? 'left' : 'right' })
    idx = Math.floor(idx / 2)
  }
  return proof
}

/** Recompute the root from a leaf hash + its proof, and check it matches. */
export function verifyMerkleProof(
  leafHash: string,
  proof: MerkleStep[],
  root: string,
): boolean {
  let acc = leafHash
  for (const step of proof) {
    acc = step.position === 'left' ? hashPair(step.hash, acc) : hashPair(acc, step.hash)
  }
  return acc === root
}

/** Sign a message (its SHA-256 digest) with a private key. Returns hex DER-less compact sig. */
export function sign(message: string, privateKeyHex: string): string {
  const digest = hashBytes(message)
  const signature = secp256k1.sign(digest, hexToBytes(privateKeyHex))
  return signature.toCompactHex()
}

/** Verify a signature against a message and public key. */
export function verify(
  message: string,
  signatureHex: string,
  publicKeyHex: string,
): boolean {
  try {
    const digest = hashBytes(message)
    return secp256k1.verify(hexToBytes(signatureHex), digest, hexToBytes(publicKeyHex))
  } catch {
    return false
  }
}

/** Short, human-friendly hash preview like "a1b2c3…d4e5f6". */
export function shortHash(hash: string, edge = 6): string {
  if (hash.length <= edge * 2 + 1) return hash
  return `${hash.slice(0, edge)}…${hash.slice(-edge)}`
}
