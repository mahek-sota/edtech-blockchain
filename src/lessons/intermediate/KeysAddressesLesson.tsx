// Intermediate Lesson 1 - Keys & Addresses.
//
// The learner sees the real one-way pipeline that underpins ownership on a
// blockchain: a secret private key derives a public key (via secp256k1), which
// in turn derives a human-shareable address (via hash160 + Base58Check). Editing
// the private key recomputes the whole chain live; an invalid key is flagged.

import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  generateKeyPair,
  publicKeyFromPrivate,
  deriveAddress,
  shortHash,
} from '../../lib/crypto'
import { Sandbox } from '../../components/Sandbox'
import { ExplainPanel, Stat, Button, Term, DeepDive, Disclosure } from '../../components/ui'
import { useProgress } from '../../store/progress'

export function KeysAddressesLesson() {
  const [privateKey, setPrivateKey] = useState(() => generateKeyPair().privateKey)
  const [revealed, setRevealed] = useState(false)
  const markComplete = useProgress((s) => s.markComplete)

  // The entire identity is a pure function of the private key.
  const derived = useMemo(() => {
    const publicKey = publicKeyFromPrivate(privateKey)
    if (!publicKey) return { valid: false as const }
    return { valid: true as const, publicKey, address: deriveAddress(publicKey) }
  }, [privateKey])

  const regenerate = () => {
    setPrivateKey(generateKeyPair().privateKey)
    markComplete('intermediate', 'keys')
  }

  const onEdit = (value: string) => {
    setPrivateKey(value.trim().toLowerCase())
    markComplete('intermediate', 'keys')
  }

  const reset = () => {
    setPrivateKey(generateKeyPair().privateKey)
    setRevealed(false)
  }

  return (
    <Sandbox
      title="Keys & Addresses"
      subtitle="One secret number derives everything: your public key, then your address."
      onReset={reset}
      deepDive={
        <DeepDive>
          <Disclosure q="How can the public key be shared safely?" defaultOpen>
            <p>
              The private key is just a 256-bit number - that's it. Multiplying it
              by a fixed point on the secp256k1 elliptic curve produces the public
              key. That multiplication is <strong>easy to do forwards but
              effectively impossible to undo</strong>: nobody can recover your
              private key from your public key, even though anyone can recompute the
              public key from the private one.
            </p>
            <p>
              So you can hand out your public key (and address) to the whole world.
              It lets people send you funds and verify your signatures, while the
              private key - the thing that actually authorizes spending - never
              leaves your control.
            </p>
          </Disclosure>

          <Disclosure q="Why hash the public key into an address?">
            <p>
              An address is <code>Base58Check(RIPEMD160(SHA256(publicKey)))</code> -
              exactly the pipeline this lesson runs. Hashing shrinks a 33-byte public
              key into a 20-byte fingerprint that's shorter, easier to share, and
              carries a built-in checksum so a mistyped address is rejected instead
              of sending funds into the void.
            </p>
            <p>
              It also adds a layer of protection: your public key isn't revealed on
              the network until you actually spend, leaving only its hash exposed in
              the meantime.
            </p>
          </Disclosure>

          <Disclosure q="What if I lose the private key?">
            <p>
              There's no reset button and no support line. The private key is the
              <em> only</em> thing that can authorize spending from its address.
              Lose it and the funds are frozen forever; leak it and anyone can drain
              them instantly.
            </p>
            <p>
              This is the double edge of self-custody: no central authority can help
              you, because by design there isn't one. "Not your keys, not your
              coins" is the whole idea made literal.
            </p>
          </Disclosure>
        </DeepDive>
      }
      explanation={
        <ExplainPanel title="What's happening">
          <p>
            Your{' '}
            <Term def="A 256-bit secret number. Whoever knows it controls the funds at the matching address - it's the one thing you must never share.">
              private key
            </Term>{' '}
            is just a giant random number. Everything else is computed from it,
            never the other way around.
          </p>
          <p>
            Multiplying it on the secp256k1 curve gives your{' '}
            <Term def="Derived from the private key by elliptic-curve multiplication - easy forwards, impossible to reverse. Safe to share publicly.">
              public key
            </Term>
            . Hashing that public key gives your{' '}
            <Term def="A short, shareable identifier hashed from your public key and wrapped in Base58Check (with a built-in typo checksum). This is what others send funds to.">
              address
            </Term>
            .
          </p>
          <p className="text-xs text-slate-400">
            Edit the private key hex below and watch the public key and address
            recompute. Break it (bad characters) and it's rejected.
          </p>
        </ExplainPanel>
      }
    >
      <div className="space-y-3">
        {/* Private key */}
        <KeyCard
          label="Private key"
          tone="secret"
          hint="256-bit secret · keep this hidden"
        >
          <div className="flex items-center gap-2">
            <input
              value={revealed ? privateKey : '•'.repeat(Math.min(privateKey.length, 64))}
              onChange={(e) => revealed && onEdit(e.target.value)}
              readOnly={!revealed}
              spellCheck={false}
              className={`min-w-0 flex-1 rounded-md border bg-white px-2 py-1.5 font-mono text-xs outline-none focus:ring-2 ${
                derived.valid
                  ? 'border-slate-200 text-ink focus:border-brand focus:ring-brand/20'
                  : 'border-invalid text-red-600 focus:ring-invalid/20'
              }`}
              aria-label="Private key (hex)"
            />
            <Button
              variant="ghost"
              onClick={() => setRevealed((r) => !r)}
              className="!px-2.5 !py-1.5 text-xs"
            >
              {revealed ? 'Hide' : 'Reveal'}
            </Button>
          </div>
          {!derived.valid && (
            <p className="mt-1.5 text-xs font-medium text-red-600">
              Not a valid secp256k1 private key. It must be 64 hex characters within
              the curve's range.
            </p>
          )}
        </KeyCard>

        <DeriveArrow label="elliptic-curve multiply (one-way)" ok={derived.valid} />

        {/* Public key */}
        <KeyCard label="Public key" tone="public" hint="compressed · safe to share">
          <div className="break-all rounded-md bg-surface-sunken px-2 py-1.5 font-mono text-xs text-ink-soft">
            {derived.valid ? (
              <span className="hash-text">{derived.publicKey}</span>
            ) : (
              <span className="italic text-slate-300">-</span>
            )}
          </div>
        </KeyCard>

        <DeriveArrow label="RIPEMD160(SHA256(·)) + Base58Check" ok={derived.valid} />

        {/* Address */}
        <KeyCard label="Address" tone="address" hint="share this to receive funds">
          <motion.div
            key={derived.valid ? derived.address : 'invalid'}
            initial={{ opacity: 0.4 }}
            animate={{ opacity: 1 }}
            className={`break-all rounded-md px-2 py-1.5 font-mono text-sm font-semibold ${
              derived.valid ? 'bg-valid-soft text-emerald-700' : 'bg-invalid-soft text-red-600'
            }`}
          >
            {derived.valid ? derived.address : 'unavailable'}
          </motion.div>
        </KeyCard>

        <div className="flex items-center justify-between gap-3 pt-1">
          <div className="grid grid-cols-2 gap-2">
            <Stat
              label="Address (short)"
              value={derived.valid ? shortHash(derived.address, 4) : '-'}
              tone={derived.valid ? 'valid' : 'invalid'}
            />
            <Stat label="Key space" value="2²⁵⁶" tone="brand" />
          </div>
          <Button variant="amber" onClick={regenerate}>
            <DiceIcon /> New keypair
          </Button>
        </div>
      </div>
    </Sandbox>
  )
}

function KeyCard({
  label,
  hint,
  tone,
  children,
}: {
  label: string
  hint: string
  tone: 'secret' | 'public' | 'address'
  children: React.ReactNode
}) {
  const accent = {
    secret: 'border-invalid/40',
    public: 'border-brand/30',
    address: 'border-valid/40',
  }[tone]
  return (
    <div className={`rounded-2xl border-2 bg-surface p-3 ${accent}`}>
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-wider text-ink">
          {label}
        </span>
        <span className="text-[10px] text-slate-400">{hint}</span>
      </div>
      {children}
    </div>
  )
}

function DeriveArrow({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className="flex items-center gap-2 pl-2">
      <svg width="18" height="22" viewBox="0 0 18 22" className="shrink-0">
        <path
          d="M9 1 L9 21 M3 15 L9 21 L15 15"
          fill="none"
          stroke={ok ? '#10b981' : '#cbd5e1'}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="font-mono text-[11px] text-slate-400">{label}</span>
    </div>
  )
}

function DiceIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <circle cx="8.5" cy="8.5" r="1.2" fill="currentColor" />
      <circle cx="15.5" cy="15.5" r="1.2" fill="currentColor" />
      <circle cx="15.5" cy="8.5" r="1.2" fill="currentColor" />
      <circle cx="8.5" cy="15.5" r="1.2" fill="currentColor" />
    </svg>
  )
}
