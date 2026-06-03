// Use Case 3 - Decentralized Identity (verifiable credentials).
//
// Three parties: an issuer (a university) signs a claim about a holder (you),
// identified by a DID derived from the holder's own key. A verifier (an employer)
// checks the issuer's signature against the issuer's public key - no phone call,
// no central database. Editing the claim or verifying against an impostor key
// breaks the check. Real secp256k1 keys and signatures throughout.

import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { generateKeyPair, sign, verify, deriveAddress, shortHash, type KeyPair } from '../../lib/crypto'
import { Sandbox } from '../../components/Sandbox'
import { ExplainPanel, Button, Term, DeepDive, Disclosure } from '../../components/ui'
import { useProgress } from '../../store/progress'

const DEFAULT_CLAIM = 'Holds a B.Sc. in Computer Science (2024)'

export function IdentityLesson() {
  const [issuer] = useState<KeyPair>(() => generateKeyPair())
  const [holder] = useState<KeyPair>(() => generateKeyPair())
  const [impostor] = useState<KeyPair>(() => generateKeyPair())

  const did = useMemo(() => `did:chain:${deriveAddress(holder.publicKey)}`, [holder.publicKey])

  const [claim, setClaim] = useState(DEFAULT_CLAIM)
  const [credential, setCredential] = useState<{ signature: string } | null>(null)
  const [impostorMode, setImpostorMode] = useState(false)
  const markComplete = useProgress((s) => s.markComplete)

  // The signed message binds the claim to the holder's DID.
  const message = `${claim}|${did}`
  const verifierKey = impostorMode ? impostor.publicKey : issuer.publicKey
  const valid = useMemo(
    () => (credential ? verify(message, credential.signature, verifierKey) : false),
    [credential, message, verifierKey],
  )

  const issue = () => {
    setCredential({ signature: sign(message, issuer.privateKey) })
    setImpostorMode(false)
    markComplete('use-cases', 'identity')
  }

  const reset = () => {
    setClaim(DEFAULT_CLAIM)
    setCredential(null)
    setImpostorMode(false)
  }

  return (
    <Sandbox
      title="Decentralized Identity"
      subtitle="Prove a credential is genuine by checking a signature - no central database to call."
      onReset={reset}
      deepDive={
        <DeepDive>
          <Disclosure q="What's a DID and a verifiable credential?" defaultOpen>
            <p>
              A <Term def="Decentralized Identifier: an ID you generate and control yourself, derived from your own keypair, with no central registrar.">DID</Term>{' '}
              is an identifier you create from your own keypair - here it's an address,
              just like in the Intermediate track. A{' '}
              <Term def="A claim about a subject (e.g. a degree) that is cryptographically signed by an issuer, so anyone can verify it without contacting the issuer.">
                verifiable credential
              </Term>{' '}
              is a statement about that DID, signed by an issuer. Because it's signed,
              anyone can confirm it's authentic offline.
            </p>
            <p>
              You hold your own credentials in your own wallet, instead of every
              service storing a copy of your identity in a database that can leak.
            </p>
          </Disclosure>

          <Disclosure q="Why is this better than 'log in with Google'?">
            <p>
              Today a few large platforms broker your identity: they see everywhere you
              log in, and a breach exposes millions of accounts at once. With signed
              credentials, the <strong>verifier checks math, not a central server</strong>.
              The issuer doesn't even need to be online, and there's no honeypot
              database to steal.
            </p>
            <p>
              It also enables <strong>selective disclosure</strong>: cryptography can
              prove "over 18" or "degree from X" without revealing your birth date or
              your whole transcript - something a username/password simply can't do.
            </p>
          </Disclosure>

          <Disclosure q="What still has to be trusted?">
            <p>
              The <em>issuer</em>. A signature only proves the credential came from a
              specific key - you still have to trust that the key really belongs to a
              legitimate university and that it issued the claim honestly. Flip on
              impostor mode below: the signature is perfectly valid math, but it's the
              wrong issuer, so the verifier rejects it.
            </p>
            <p>
              Blockchains and registries help by publishing which keys belong to which
              trusted issuers, but the root of trust is still the issuer's reputation.
            </p>
          </Disclosure>
        </DeepDive>
      }
      explanation={
        <ExplainPanel title="What's happening">
          <p>
            An <strong>issuer</strong> (a university) signs a claim about you. You're
            identified by a{' '}
            <Term def="Decentralized Identifier - an ID derived from your own public key, that you alone control.">
              DID
            </Term>{' '}
            you generated yourself, so the credential is bound to your key.
          </p>
          <p>
            A <strong>verifier</strong> (an employer) checks the issuer's{' '}
            <Term def="Checking the issuer's signature against the issuer's public key proves the credential is authentic and unaltered - no need to phone the university.">
              signature
            </Term>
            . Edit the claim after issuing, or switch to an impostor issuer, and
            verification fails.
          </p>
        </ExplainPanel>
      }
    >
      <div className="space-y-3">
        {/* Issuer */}
        <RoleCard role="Issuer" subtitle="State University" accent="brand">
          <KV label="issuer public key" value={shortHash(issuer.publicKey, 8)} />
          <div className="mt-2">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Credential claim
            </label>
            <input
              value={claim}
              onChange={(e) => setClaim(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
            />
          </div>
          {credential && claim !== DEFAULT_CLAIM && (
            <p className="mt-1.5 text-[11px] font-medium text-amber-600">
              Claim changed since it was signed - the signature won't match anymore.
            </p>
          )}
        </RoleCard>

        <FlowArrow label="issues signed credential to" />

        {/* Holder */}
        <RoleCard role="Holder" subtitle="You" accent="valid">
          <KV label="your DID" value={`did:chain:${shortHash(deriveAddress(holder.publicKey), 6)}`} />
          {credential ? (
            <div className="mt-2 rounded-lg bg-surface-sunken p-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                held credential
              </div>
              <div className="mt-0.5 text-xs text-ink">"{claim}"</div>
              <div className="mt-1 break-all font-mono text-[10px] text-slate-400">
                sig: {shortHash(credential.signature, 10)}
              </div>
            </div>
          ) : (
            <p className="mt-2 text-xs italic text-slate-400">No credential yet - issue one above.</p>
          )}
        </RoleCard>

        <FlowArrow label="presents credential to" />

        {/* Verifier */}
        <RoleCard role="Verifier" subtitle="An employer" accent="mining">
          <label className="flex items-center gap-2 text-xs text-slate-500">
            <input
              type="checkbox"
              checked={impostorMode}
              onChange={(e) => setImpostorMode(e.target.checked)}
              className="accent-brand"
            />
            Verify against an impostor issuer key
          </label>

          {credential ? (
            <motion.div
              key={`${valid}-${impostorMode}-${claim}`}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className={`mt-2 rounded-lg px-3 py-2 text-sm font-semibold ${
                valid ? 'bg-valid-soft text-emerald-700' : 'bg-invalid-soft text-red-700'
              }`}
            >
              {valid
                ? '✓ Credential verified - genuinely signed by the issuer, unaltered.'
                : impostorMode
                  ? '✗ Rejected - signed by a different key, not the trusted issuer.'
                  : '✗ Rejected - the claim does not match what was signed.'}
            </motion.div>
          ) : (
            <p className="mt-2 text-xs italic text-slate-400">Nothing presented yet.</p>
          )}
        </RoleCard>

        <Button variant="primary" onClick={issue} className="w-full">
          {credential ? 'Re-issue credential for current claim' : 'Issue & sign credential'}
        </Button>
      </div>
    </Sandbox>
  )
}

function RoleCard({
  role,
  subtitle,
  accent,
  children,
}: {
  role: string
  subtitle: string
  accent: 'brand' | 'valid' | 'mining'
  children: React.ReactNode
}) {
  const border = {
    brand: 'border-brand/30',
    valid: 'border-valid/40',
    mining: 'border-mining/40',
  }[accent]
  const badge = {
    brand: 'bg-brand-soft text-brand-deep',
    valid: 'bg-valid-soft text-emerald-700',
    mining: 'bg-mining-soft text-amber-700',
  }[accent]
  return (
    <div className={`rounded-2xl border-2 bg-surface p-3 ${border}`}>
      <div className="mb-1 flex items-center gap-2">
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${badge}`}>
          {role}
        </span>
        <span className="text-sm font-bold text-ink">{subtitle}</span>
      </div>
      {children}
    </div>
  )
}

function KV({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-2 text-xs">
      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</span>
      <span className="font-mono text-ink-soft">{value}</span>
    </div>
  )
}

function FlowArrow({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2 pl-3 text-[11px] text-slate-400">
      <svg width="14" height="16" viewBox="0 0 14 16" className="shrink-0">
        <path d="M7 1 V15 M2 10 L7 15 L12 10" fill="none" stroke="#cbd5e1" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {label}
    </div>
  )
}
