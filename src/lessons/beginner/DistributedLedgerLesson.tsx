// Lesson 4 - Distributed Ledger.
//
// The same chain lives on three independent peers. Each peer derives its own
// hashes, so tampering with one peer's block changes that peer's chain tip - and
// it visibly falls out of agreement with the others. The majority tip is treated
// as "the network's truth"; dissenting peers glow red until they resync.
//
// A small D3-rendered network sits on top to show, at a glance, which peers
// currently agree (gossip links + node colour).

import { useEffect, useMemo, useRef, useState } from 'react'
import * as d3 from 'd3'
import { motion } from 'framer-motion'
import { hashBlock, meetsDifficulty, shortHash } from '../../lib/crypto'
import { Sandbox } from '../../components/Sandbox'
import { ExplainPanel, Button, Term, DeepDive, Disclosure } from '../../components/ui'
import { useProgress } from '../../store/progress'

const GENESIS_PREV = '0'.repeat(64)
const DIFFICULTY = 2
const SEED_DATA = ['Genesis', 'Alice → Bob: 5', 'Bob → Carol: 3', 'Carol → Dave: 1']
const PEER_NAMES = ['Peer A', 'Peer B', 'Peer C']

interface PeerChain {
  data: string[]
  nonces: number[]
}

function tipHash(chain: PeerChain): string {
  let prev = GENESIS_PREV
  for (let i = 0; i < chain.data.length; i++) {
    prev = hashBlock({ index: i, data: chain.data[i], prevHash: prev, nonce: chain.nonces[i] })
  }
  return prev
}

/** Build one valid seed chain (mined at low difficulty), shared by all peers. */
function buildSeedChain(): PeerChain {
  const nonces: number[] = []
  let prev = GENESIS_PREV
  for (let i = 0; i < SEED_DATA.length; i++) {
    let nonce = 0
    while (!meetsDifficulty(hashBlock({ index: i, data: SEED_DATA[i], prevHash: prev, nonce }), DIFFICULTY)) {
      nonce++
    }
    nonces.push(nonce)
    prev = hashBlock({ index: i, data: SEED_DATA[i], prevHash: prev, nonce })
  }
  return { data: [...SEED_DATA], nonces }
}

export function DistributedLedgerLesson() {
  const [peers, setPeers] = useState<PeerChain[]>(() => {
    const seed = buildSeedChain()
    return [0, 1, 2].map(() => ({ data: [...seed.data], nonces: [...seed.nonces] }))
  })
  const markComplete = useProgress((s) => s.markComplete)

  const tips = peers.map(tipHash)

  // Consensus = the tip hash held by the most peers.
  const consensusTip = useMemo(() => {
    const counts = new Map<string, number>()
    tips.forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1))
    let best = tips[0]
    let bestN = 0
    counts.forEach((n, t) => {
      if (n > bestN) {
        bestN = n
        best = t
      }
    })
    return best
  }, [tips])

  const agreement = tips.map((t) => t === consensusTip)
  const consensusChain = peers[tips.findIndex((t) => t === consensusTip)]

  const editBlock = (peerIdx: number, blockIdx: number, value: string) => {
    setPeers((ps) =>
      ps.map((p, i) =>
        i === peerIdx ? { ...p, data: p.data.map((d, j) => (j === blockIdx ? value : d)) } : p,
      ),
    )
    markComplete('beginner', 'distributed-ledger')
  }

  const resync = (peerIdx: number) => {
    setPeers((ps) =>
      ps.map((p, i) =>
        i === peerIdx
          ? { data: [...consensusChain.data], nonces: [...consensusChain.nonces] }
          : p,
      ),
    )
  }

  const reset = () => {
    const seed = buildSeedChain()
    setPeers([0, 1, 2].map(() => ({ data: [...seed.data], nonces: [...seed.nonces] })))
  }

  const allAgree = agreement.every(Boolean)

  return (
    <Sandbox
      title="Distributed Ledger"
      subtitle="No central copy - every peer holds the whole chain and they vote."
      onReset={reset}
      deepDive={
        <DeepDive>
          <Disclosure q="What does 'distributed' actually buy us?" defaultOpen>
            <p>
              In most systems there's one authoritative database - a bank's server,
              say - and you have to trust whoever controls it. A distributed ledger
              has <strong>no such center</strong>. Every peer keeps a full copy of
              the entire chain, and they continuously share updates with each other.
            </p>
            <p>
              That means there's no single computer to hack, bribe, shut down, or
              quietly alter. To change the record you'd have to convince the majority
              of independent peers at once - which, thanks to mining, is
              extraordinarily expensive.
            </p>
          </Disclosure>

          <Disclosure q="How do peers agree without a boss?">
            <p>
              They follow a shared rule instead of a leader. Each peer can check any
              chain for itself (are all the hashes linked? does every block meet the
              difficulty?), and when versions differ, peers accept the one backed by
              the most <strong>proof-of-work</strong> - the chain the majority is
              building on.
            </p>
            <p>
              That's <Term def="Agreement across the network on one shared history, reached by following common rules rather than trusting an authority.">consensus</Term>.
              A tampered copy is valid-looking only to its owner; the moment it
              disagrees with the majority's chain tip, everyone else just ignores it,
              and that peer can resync to rejoin.
            </p>
          </Disclosure>

          <Disclosure q="What is a 51% attack?">
            <p>
              Since the network trusts whichever chain has the most mining work
              behind it, an attacker who controlled more than half of all mining
              power could, in principle, out-build the honest majority and force
              through their own version of history.
            </p>
            <p>
              On a small network that's feasible; on a large one it would cost more
              in hardware and electricity than it could ever steal - which is exactly
              why decentralization and a large pool of honest miners matter. Owning a
              majority is the only real way to "rewrite history," and it's meant to be
              prohibitively expensive.
            </p>
          </Disclosure>
        </DeepDive>
      }
      explanation={
        <ExplainPanel title="What's happening">
          <p>
            There's no master copy of a blockchain. The <strong>same chain is
            replicated</strong> across many independent{' '}
            <Term def="A computer running the blockchain software. It keeps its own full copy of the chain and swaps updates with other peers - there's no central server in charge.">
              peers
            </Term>
            , and they constantly compare notes.
          </p>
          <p>
            Tamper with a block on one peer and its{' '}
            <Term def="The hash of the last block - the very end of the chain. Because every block feeds the next, the tip is a single fingerprint for the entire chain. If two peers show the same tip, their whole histories match.">
              chain tip
            </Term>{' '}
            changes - that peer now <strong>disagrees with the majority</strong>{' '}
            and its copy is said to have{' '}
            <Term def="When one peer's chain splits off and no longer matches the others. The diagram marks a forked peer in red until it resyncs back to the majority.">
              forked
            </Term>
            . The honest majority is the source of truth; the lone tampered copy is
            simply outvoted.
          </p>
          <p>
            This is{' '}
            <Term def="Agreement across the network on one shared history. The version most peers hold wins, so no single peer can rewrite the past on its own.">
              consensus
            </Term>
            : to actually rewrite history you'd need to out-compute more than half
            the network, not just edit your own copy.
          </p>
        </ExplainPanel>
      }
    >
      <div className="space-y-5">
        <PeerNetwork agreement={agreement} />

        <div
          className={`rounded-xl px-4 py-2 text-center text-sm font-semibold ${
            allAgree ? 'bg-valid-soft text-emerald-700' : 'bg-invalid-soft text-red-700'
          }`}
        >
          {allAgree
            ? '✓ All three peers agree - the ledger is in consensus.'
            : `✗ Consensus broken - ${agreement.filter((a) => !a).length} peer(s) disagree with the majority.`}
        </div>

        <div className="grid gap-3 lg:grid-cols-3">
          {peers.map((peer, pi) => (
            <PeerCard
              key={pi}
              name={PEER_NAMES[pi]}
              chain={peer}
              inConsensus={agreement[pi]}
              tip={tips[pi]}
              onEdit={(bi, v) => editBlock(pi, bi, v)}
              onResync={() => resync(pi)}
            />
          ))}
        </div>
      </div>
    </Sandbox>
  )
}

// --- Per-peer ledger card -------------------------------------------------

function PeerCard({
  name,
  chain,
  inConsensus,
  tip,
  onEdit,
  onResync,
}: {
  name: string
  chain: PeerChain
  inConsensus: boolean
  tip: string
  onEdit: (blockIdx: number, value: string) => void
  onResync: () => void
}) {
  return (
    <motion.div
      layout
      className={`rounded-2xl border-2 bg-white p-3 transition-colors ${
        inConsensus ? 'border-valid/60' : 'border-invalid'
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span
            className={`h-2.5 w-2.5 rounded-full ${inConsensus ? 'bg-valid' : 'bg-invalid'}`}
          />
          <span className="text-sm font-bold text-ink">{name}</span>
        </div>
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
            inConsensus ? 'bg-valid-soft text-emerald-700' : 'bg-invalid-soft text-red-700'
          }`}
        >
          {inConsensus ? 'in sync' : 'forked'}
        </span>
      </div>

      <div className="mt-3 space-y-1.5">
        {chain.data.map((d, bi) => (
          <div key={bi} className="flex items-center gap-2">
            <span className="grid h-5 w-5 shrink-0 place-items-center rounded bg-ink text-[9px] font-bold text-white">
              {bi}
            </span>
            <input
              value={d}
              onChange={(e) => onEdit(bi, e.target.value)}
              className="min-w-0 flex-1 rounded-md border border-slate-200 bg-surface-muted px-2 py-1 text-xs text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
              aria-label={`${name} block ${bi}`}
            />
          </div>
        ))}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
        <div className="min-w-0">
          <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">
            <Term def="The hash of this peer's last block - a single fingerprint for its whole chain. Matching tips mean matching histories.">
              Chain tip
            </Term>
          </div>
          <div
            className={`font-mono text-[11px] ${inConsensus ? 'text-emerald-600' : 'text-red-600'}`}
          >
            {shortHash(tip, 6)}
          </div>
        </div>
        {!inConsensus && (
          <Button variant="ghost" onClick={onResync} className="!px-2.5 !py-1 text-[11px]">
            Resync
          </Button>
        )}
      </div>
    </motion.div>
  )
}

// --- D3 peer network graph ------------------------------------------------

function PeerNetwork({ agreement }: { agreement: boolean[] }) {
  const ref = useRef<SVGSVGElement | null>(null)

  useEffect(() => {
    const svg = d3.select(ref.current)
    const W = 320
    const H = 130
    svg.selectAll('*').remove()

    // Fixed triangle layout - three gossiping peers.
    const nodes = [
      { id: 0, x: 60, y: 95 },
      { id: 1, x: 160, y: 35 },
      { id: 2, x: 260, y: 95 },
    ]
    const links = [
      [0, 1],
      [1, 2],
      [0, 2],
    ]

    const color = (i: number) => (agreement[i] ? '#10b981' : '#ef4444')

    // Links - dashed where the two endpoints disagree (gossip mismatch).
    svg
      .append('g')
      .selectAll('line')
      .data(links)
      .join('line')
      .attr('x1', (d) => nodes[d[0]].x)
      .attr('y1', (d) => nodes[d[0]].y)
      .attr('x2', (d) => nodes[d[1]].x)
      .attr('y2', (d) => nodes[d[1]].y)
      .attr('stroke', (d) => (agreement[d[0]] && agreement[d[1]] ? '#10b981' : '#cbd5e1'))
      .attr('stroke-width', 2)
      .attr('stroke-dasharray', (d) => (agreement[d[0]] && agreement[d[1]] ? '0' : '5 4'))

    const g = svg
      .append('g')
      .selectAll('g')
      .data(nodes)
      .join('g')
      .attr('transform', (d) => `translate(${d.x},${d.y})`)

    g.append('circle')
      .attr('r', 18)
      .attr('fill', (d) => color(d.id))
      .attr('fill-opacity', 0.15)
      .attr('stroke', (d) => color(d.id))
      .attr('stroke-width', 2.5)

    g.append('text')
      .text((d) => String.fromCharCode(65 + d.id))
      .attr('text-anchor', 'middle')
      .attr('dy', '0.35em')
      .attr('font-size', 13)
      .attr('font-weight', 700)
      .attr('fill', (d) => color(d.id))

    svg.attr('viewBox', `0 0 ${W} ${H}`)
  }, [agreement])

  return (
    <div className="flex justify-center">
      <svg ref={ref} className="h-[130px] w-[320px] max-w-full" role="img" aria-label="Peer network consensus" />
    </div>
  )
}
