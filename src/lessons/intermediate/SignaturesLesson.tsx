// Intermediate Lesson 2 - Digital Signatures.
//
// The learner signs a message with a private key, then watches verification flip
// from valid to invalid the instant anything changes: edit the message, tamper
// the signature, or check it against a different key. Every signature and check
// is a genuine secp256k1 ECDSA operation.

import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { generateKeyPair, sign, verify, shortHash, type KeyPair } from '../../lib/crypto'
import { Sandbox } from '../../components/Sandbox'
import { ExplainPanel, Button, Term, DeepDive, Disclosure } from '../../components/ui'
import { useProgress } from '../../store/progress'

const DEFAULT_MESSAGE = 'I authorize sending 10 coins to Bob.'

export function SignaturesLesson() {
  const [keys, setKeys] = useState<KeyPair>(() => generateKeyPair())
  const [message, setMessage] = useState(DEFAULT_MESSAGE)
  // The signature is captured at signing time over a SPECIFIC message + key.
  const [signed, setSigned] = useState<{ signature: string; message: string } | null>(null)
  const [tampered, setTampered] = useState(false)
  const markComplete = useProgress((s) => s.markComplete)

  // Verify the captured signature against the CURRENT message and public key.
  const result = useMemo(() => {
    if (!signed) return null
    return verify(message, signed.signature, keys.publicKey)
  }, [signed, message, keys.publicKey])

  const doSign = () => {
    setSigned({ signature: sign(message, keys.privateKey), message })
    setTampered(false)
    markComplete('intermediate', 'signatures')
  }

  const tamperSignature = () => {
    if (!signed) return
    // Flip the last hex nibble - a one-character change is enough to invalidate.
    const last = signed.signature.slice(-1)
    const flipped = last === 'f' ? 'e' : 'f'
    setSigned({ ...signed, signature: signed.signature.slice(0, -1) + flipped })
    setTampered(true)
  }

  const newKeys = () => {
    setKeys(generateKeyPair())
    setSigned(null)
    setTampered(false)
  }

  const reset = () => {
    setKeys(generateKeyPair())
    setMessage(DEFAULT_MESSAGE)
    setSigned(null)
    setTampered(false)
  }

  const messageChanged = signed != null && message !== signed.message

  return (
    <Sandbox
      title="Digital Signatures"
      subtitle="Prove a message came from you - without ever revealing your key."
      onReset={reset}
      deepDive={
        <DeepDive>
          <Disclosure q="What does a signature actually prove?" defaultOpen>
            <p>
              Three things at once: <strong>authenticity</strong> (it was produced
              by the holder of the private key), <strong>integrity</strong> (the
              message hasn't changed since signing), and{' '}
              <strong>non-repudiation</strong> (the signer can't later deny it). All
              of that, and the private key never leaves the signer's hands.
            </p>
            <p>
              Verification uses only the <em>public</em> key. Anyone can confirm the
              signature is valid; nobody can forge one without the secret.
            </p>
          </Disclosure>

          <Disclosure q="Why does one tiny change break it?">
            <p>
              Signing doesn't run over the raw message - it runs over the message's{' '}
              <strong>hash</strong>. Thanks to the avalanche effect from the
              Hashing lesson, changing a single character produces a completely
              different hash, so the signature no longer matches. There's no "close
              enough"; it's valid or it isn't.
            </p>
            <p>
              The same applies to the signature itself (try the Tamper button) and
              to the key: verify against a different public key and it fails, because
              that key was never involved.
            </p>
          </Disclosure>

          <Disclosure q="How does this power a blockchain?">
            <p>
              Every transaction is a signed message saying "move these coins." The
              network verifies the signature against the public key that owns the
              funds before accepting it. That's how the system enforces ownership
              with no bank in the loop - math, not permission.
            </p>
            <p>
              You'll put hashing, keys, and signatures together in the Transactions
              lesson, where signed messages actually move value around.
            </p>
          </Disclosure>
        </DeepDive>
      }
      explanation={
        <ExplainPanel title="What's happening">
          <p>
            A{' '}
            <Term def="A short proof, produced with your private key, that you approved this exact message. Anyone can check it with your public key, but only you could have created it.">
              digital signature
            </Term>{' '}
            is created with your <strong>private key</strong> over a specific
            message, and checked with your <strong>public key</strong>.
          </p>
          <p>
            Sign the message below, then change a single character - verification
            flips to <span className="font-semibold text-red-600">invalid</span>{' '}
            instantly, because the signature was bound to the <em>original</em>{' '}
            message.
          </p>
          <p className="text-xs text-slate-400">
            Real secp256k1 ECDSA, computed in your browser.
          </p>
        </ExplainPanel>
      }
    >
      <div className="space-y-4">
        {/* Signing key */}
        <div className="rounded-2xl border-2 border-brand/30 bg-surface p-3">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-ink">
              Signing key
            </span>
            <Button variant="ghost" onClick={newKeys} className="!px-2.5 !py-1 text-[11px]">
              New keys
            </Button>
          </div>
          <div className="grid gap-1.5 text-xs sm:grid-cols-2">
            <KeyLine label="public" value={shortHash(keys.publicKey, 8)} tone="public" />
            <KeyLine label="private" value="•••••• (hidden)" tone="secret" />
          </div>
        </div>

        {/* Message */}
        <div>
          <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Message to sign
          </label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={2}
            spellCheck={false}
            className="mt-1 w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-ink outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
          />
          {messageChanged && (
            <p className="mt-1 text-xs font-medium text-amber-600">
              Message edited since signing - the old signature no longer matches.
            </p>
          )}
        </div>

        {/* Signature + verdict */}
        {signed ? (
          <div className="space-y-3">
            <div className="rounded-2xl border-2 border-slate-200 bg-surface p-3">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-ink">
                  Signature
                </span>
                {tampered && (
                  <span className="text-[10px] font-bold uppercase text-red-600">
                    tampered
                  </span>
                )}
              </div>
              <div className="break-all rounded-md bg-surface-sunken px-2 py-1.5 font-mono text-[11px] text-ink-soft">
                <span className="hash-text">{signed.signature}</span>
              </div>
            </div>

            <motion.div
              key={`${result}-${tampered}-${messageChanged}`}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className={`rounded-xl px-4 py-3 text-center text-sm font-semibold ${
                result ? 'bg-valid-soft text-emerald-700' : 'bg-invalid-soft text-red-700'
              }`}
            >
              {result
                ? '✓ Valid - this key signed this exact message.'
                : '✗ Invalid - the signature does not match this message and key.'}
            </motion.div>

            <div className="flex flex-wrap gap-2">
              <Button variant="primary" onClick={doSign} className="flex-1">
                <PenIcon /> Re-sign current message
              </Button>
              <Button variant="danger" onClick={tamperSignature} disabled={tampered}>
                Tamper signature
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="amber" onClick={doSign} className="w-full">
            <PenIcon /> Sign message
          </Button>
        )}
      </div>
    </Sandbox>
  )
}

function KeyLine({
  label,
  value,
  tone,
}: {
  label: string
  value: string
  tone: 'public' | 'secret'
}) {
  return (
    <div className="flex items-center gap-2 rounded-md bg-surface-sunken px-2 py-1">
      <span
        className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
          tone === 'public' ? 'bg-brand-soft text-brand-deep' : 'bg-invalid-soft text-red-700'
        }`}
      >
        {label}
      </span>
      <span className="truncate font-mono text-[11px] text-ink-soft">{value}</span>
    </div>
  )
}

function PenIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
    </svg>
  )
}
