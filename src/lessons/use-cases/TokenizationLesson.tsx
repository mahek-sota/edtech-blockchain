// Use Case 4 - Tokenization & NFTs.
//
// An asset's metadata is hashed into a unique token id, minted to a creator, and
// then transferred between wallets. The ledger tracks exactly one owner at a time
// and records the full chain of custody. Metadata is frozen at mint (its hash IS
// the token id), which is what makes the token uniquely and verifiably itself.

import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { generateKeyPair, deriveAddress, hashString, shortHash } from '../../lib/crypto'
import { Sandbox } from '../../components/Sandbox'
import { ExplainPanel, Stat, Button, Term, DeepDive, Disclosure } from '../../components/ui'
import { useProgress } from '../../store/progress'

interface Wallet {
  id: string
  name: string
  address: string
}

interface Transfer {
  from: string
  to: string
}

export function TokenizationLesson() {
  // Three wallets with real derived addresses.
  const wallets = useMemo<Wallet[]>(
    () =>
      ['Alice', 'Bob', 'Carol'].map((name) => ({
        id: name.toLowerCase(),
        name,
        address: deriveAddress(generateKeyPair().publicKey),
      })),
    [],
  )

  const [name, setName] = useState('Sunrise #1')
  const [artist, setArtist] = useState('Alice')
  const [minted, setMinted] = useState(false)
  const [owner, setOwner] = useState('alice')
  const [history, setHistory] = useState<Transfer[]>([])
  const [recipient, setRecipient] = useState('bob')
  const markComplete = useProgress((s) => s.markComplete)

  // The token id is the hash of the metadata - unique to this exact content.
  const tokenId = useMemo(() => hashString(`${name}|${artist}`), [name, artist])
  const ownerWallet = wallets.find((w) => w.id === owner)!

  const mint = () => {
    setMinted(true)
    setOwner('alice')
    setHistory([{ from: 'mint', to: 'alice' }])
    setRecipient('bob')
    markComplete('use-cases', 'tokenization')
  }

  const transfer = () => {
    if (recipient === owner) return
    setHistory((h) => [...h, { from: owner, to: recipient }])
    setOwner(recipient)
    markComplete('use-cases', 'tokenization')
  }

  const reset = () => {
    setName('Sunrise #1')
    setArtist('Alice')
    setMinted(false)
    setOwner('alice')
    setHistory([])
    setRecipient('bob')
  }

  const nameOf = (id: string) => (id === 'mint' ? 'Minted' : wallets.find((w) => w.id === id)?.name ?? id)

  return (
    <Sandbox
      title="Tokenization & NFTs"
      subtitle="Turn a unique asset into a token the ledger can own and transfer - one holder at a time."
      onReset={reset}
      deepDive={
        <DeepDive>
          <Disclosure q="What does 'tokenize' really mean?" defaultOpen>
            <p>
              Tokenizing means representing ownership of something - art, a house, a
              bond, a concert ticket - as an entry on a blockchain. The ledger becomes
              the authoritative record of who owns it, and transferring the token
              transfers the claim, instantly and without a central registrar.
            </p>
            <p>
              Because the chain enforces a single owner and a complete history, you get
              provable scarcity and provenance for digital things, which previously
              could be copied endlessly.
            </p>
          </Disclosure>

          <Disclosure q="Fungible tokens vs NFTs?">
            <p>
              <Term def="Fungible: every unit is interchangeable, like dollars or loyalty points. One token is exactly as good as any other, and they're tracked as balances.">
                Fungible tokens
              </Term>{' '}
              are interchangeable - one is as good as another, tracked as balances. An{' '}
              <Term def="Non-Fungible Token: a one-of-a-kind token with a unique id, used to represent a specific, distinct asset.">
                NFT
              </Term>{' '}
              is unique: it has its own id and represents one specific item, which is
              why the token here has a single owner rather than a balance.
            </p>
            <p>
              The token id here is literally the hash of the metadata, so two different
              artworks can never collide - and changing the metadata would be a
              different token entirely.
            </p>
          </Disclosure>

          <Disclosure q="What does owning the token actually get you?">
            <p>
              On-chain, it proves you control the entry - the provenance and current
              ownership are indisputable. What it means <em>off</em>-chain (copyright,
              physical possession, royalties) depends on the legal rights attached to
              the token, which the blockchain itself can't enforce.
            </p>
            <p>
              Often the artwork or document lives elsewhere and only its hash is
              on-chain (like the provenance lesson), so the token guarantees{' '}
              <em>which</em> file is the real one, not where it's stored.
            </p>
          </Disclosure>
        </DeepDive>
      }
      explanation={
        <ExplainPanel title="What's happening">
          <p>
            An asset's details are hashed into a unique{' '}
            <Term def="A unique identifier for the token, here computed as the hash of its metadata. Different content always yields a different id.">
              token id
            </Term>
            . <strong>Minting</strong> records it on the ledger, owned by its creator.
          </p>
          <p>
            <strong>Transferring</strong> hands the token to another wallet - the
            ledger always shows exactly one{' '}
            <Term def="The single wallet that currently holds the token. The chain enforces one owner at a time and records every past transfer.">
              owner
            </Term>{' '}
            and the full chain of custody. Metadata is frozen at mint, so the id never
            changes.
          </p>
        </ExplainPanel>
      }
    >
      <div className="space-y-4">
        {!minted ? (
          <>
            <div className="rounded-2xl border-2 border-brand/30 bg-surface p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Asset metadata
              </div>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                <Field label="Name" value={name} onChange={setName} />
                <Field label="Artist" value={artist} onChange={setArtist} />
              </div>
              <div className="mt-3 rounded-lg bg-surface-sunken px-3 py-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  token id = SHA-256(metadata)
                </div>
                <div className="mt-0.5 break-all font-mono text-xs text-brand-deep">{tokenId}</div>
              </div>
              <p className="mt-2 text-[11px] text-slate-400">
                Change the metadata and the id changes - the token is bound to its exact content.
              </p>
            </div>
            <Button variant="primary" onClick={mint} className="w-full">
              <SparkIcon /> Mint NFT to Alice
            </Button>
          </>
        ) : (
          <>
            {/* Token card */}
            <div className="rounded-2xl border-2 border-valid/40 bg-surface p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-lg font-extrabold text-ink">{name}</div>
                  <div className="text-sm text-slate-500">by {artist}</div>
                </div>
                <span className="rounded-full bg-valid-soft px-2.5 py-0.5 text-[10px] font-bold uppercase text-emerald-700">
                  minted
                </span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Stat label="Token id" value={shortHash(tokenId, 5)} tone="brand" />
                <Stat label="Owner" value={ownerWallet.name} tone="valid" />
              </div>
              <div className="mt-2 font-mono text-[10px] text-slate-400">
                owner address: {shortHash(ownerWallet.address, 8)}
              </div>
            </div>

            {/* Transfer controls */}
            <div className="rounded-2xl border border-slate-200 bg-surface p-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Transfer ownership
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="text-sm text-slate-500">to</span>
                {wallets.map((w) => (
                  <button
                    key={w.id}
                    onClick={() => setRecipient(w.id)}
                    disabled={w.id === owner}
                    className={`rounded-lg border-2 px-3 py-1.5 text-sm font-semibold transition ${
                      w.id === owner
                        ? 'cursor-not-allowed border-slate-100 text-slate-300'
                        : recipient === w.id
                          ? 'border-brand bg-brand-soft/50 text-brand-deep'
                          : 'border-slate-200 text-ink hover:border-brand/40'
                    }`}
                  >
                    {w.name}
                    {w.id === owner && ' (owner)'}
                  </button>
                ))}
                <Button variant="amber" onClick={transfer} disabled={recipient === owner}>
                  Transfer →
                </Button>
              </div>
            </div>

            {/* Ownership history */}
            <div>
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Chain of custody
              </div>
              <div className="space-y-1.5">
                <AnimatePresence>
                  {history.map((t, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="flex items-center gap-2 rounded-lg bg-surface-sunken px-3 py-1.5 text-sm"
                    >
                      <span className="grid h-5 w-5 place-items-center rounded-full bg-ink text-[10px] font-bold text-white">
                        {i + 1}
                      </span>
                      <span className="font-medium text-slate-500">{nameOf(t.from)}</span>
                      <span className="text-slate-300">→</span>
                      <span className="font-semibold text-ink">{nameOf(t.to)}</span>
                      {i === history.length - 1 && (
                        <span className="ml-auto text-[10px] font-bold uppercase text-emerald-600">
                          current
                        </span>
                      )}
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>

            <Button variant="ghost" onClick={reset} className="w-full">
              Burn & mint a new one
            </Button>
          </>
        )}
      </div>
    </Sandbox>
  )
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (v: string) => void
}) {
  return (
    <div>
      <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">{label}</div>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-0.5 w-full rounded-md border border-slate-200 bg-white px-2 py-1.5 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
      />
    </div>
  )
}

function SparkIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8" />
    </svg>
  )
}
