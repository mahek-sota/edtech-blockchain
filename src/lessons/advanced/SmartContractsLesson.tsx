// Advanced Lesson 4 - Smart Contracts (a stack machine you can step through).
//
// The learner writes a tiny program of stack opcodes and single-steps the VM,
// watching the stack, program counter and remaining gas change with each
// instruction. Running out of gas halts execution - the same safety valve that
// stops real smart contracts from looping forever on a public network.

import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { parseProgram, step, initialState, GAS, type VMState } from '../../lib/vm'
import { Sandbox } from '../../components/Sandbox'
import { ExplainPanel, Stat, Button, Term, DeepDive, Disclosure } from '../../components/ui'
import { useProgress } from '../../store/progress'

const EXAMPLES: Record<string, string> = {
  'Arithmetic: (3 + 4) × 2': `PUSH 3
PUSH 4
ADD
PUSH 2
MUL`,
  'Compare two numbers': `PUSH 10
PUSH 7
GT`,
  'Square via DUP': `PUSH 9
DUP
MUL`,
}

const GAS_LIMIT = 100

export function SmartContractsLesson() {
  const [source, setSource] = useState(EXAMPLES['Arithmetic: (3 + 4) × 2'])
  const [state, setState] = useState<VMState>(() => initialState(GAS_LIMIT))
  const [running, setRunning] = useState(false)
  const markComplete = useProgress((s) => s.markComplete)

  const parsed = useMemo(() => parseProgram(source), [source])
  const instrs = parsed.instrs

  const reload = (text: string) => {
    setSource(text)
    setState(initialState(GAS_LIMIT))
    setRunning(false)
  }

  const doStep = () => {
    if (parsed.error) return
    setRunning(true)
    setState((s) => step(instrs, s))
    markComplete('advanced', 'smart-contracts')
  }

  const runAll = () => {
    if (parsed.error) return
    let s = running ? state : initialState(GAS_LIMIT)
    let guard = 0
    while (!s.halted && guard++ < 1000) s = step(instrs, s)
    setState(s)
    setRunning(true)
    markComplete('advanced', 'smart-contracts')
  }

  const restart = () => {
    setState(initialState(GAS_LIMIT))
    setRunning(false)
  }

  const reset = () => reload(EXAMPLES['Arithmetic: (3 + 4) × 2'])

  const gasUsed = GAS_LIMIT - state.gas
  const result = state.halted && !state.error ? state.stack[state.stack.length - 1] : undefined

  return (
    <Sandbox
      title="Smart Contracts"
      subtitle="A program every node runs identically - metered by gas so it can't run forever."
      onReset={reset}
      deepDive={
        <DeepDive>
          <Disclosure q="What makes this a 'smart contract'?" defaultOpen>
            <p>
              A smart contract is just code that lives on the blockchain and runs the
              same way on <strong>every</strong> node. Because they all start from the
              same state and execute the same instructions, they all reach the same
              result - no central server, no trusted operator. The stack machine here
              is a miniature of the Ethereum Virtual Machine that does exactly this.
            </p>
            <p>
              "Contract" because the code's rules are enforced by the network, not by
              a person: if the program says funds move when a condition is met, they
              move, automatically and unstoppably.
            </p>
          </Disclosure>

          <Disclosure q="Why does every instruction cost gas?">
            <p>
              Thousands of computers run your contract, so an infinite loop would
              freeze the whole network. <Term def="A per-instruction fee paid in the chain's currency. Each opcode has a fixed gas cost; when a transaction's gas budget runs out, execution halts and is reverted.">Gas</Term>{' '}
              solves this: every opcode has a price, and a transaction carries a gas
              budget. Run out and execution stops immediately - try shrinking the
              limit and watch it halt mid-program.
            </p>
            <p>
              Gas also aligns incentives: complex computation costs more, so users
              pay roughly in proportion to the work they impose on the network, and
              spammers can't run heavy code for free.
            </p>
          </Disclosure>

          <Disclosure q="Why a stack instead of variables?">
            <p>
              A stack machine is tiny and unambiguous: every operation takes its
              inputs from the top of the stack and pushes its result back. That
              simplicity makes it easy for every node to implement identically and to
              reason about for security - critical when bugs can cost real money.
            </p>
            <p>
              Real VMs add memory, storage, and contract calls on top, but the
              core - push values, apply operations, leave a result - is exactly what
              you're stepping through here.
            </p>
          </Disclosure>
        </DeepDive>
      }
      explanation={
        <ExplainPanel title="What's happening">
          <p>
            This is a{' '}
            <Term def="A computer that holds values on a stack: each operation pops its inputs off the top and pushes its result back. Simple enough that every node runs it identically.">
              stack machine
            </Term>
            . <code>PUSH</code> puts a number on the stack; <code>ADD</code>,{' '}
            <code>MUL</code> and friends pop the top values and push a result.
          </p>
          <p>
            Press <strong>Step</strong> to run one instruction at a time and watch
            the stack change. Each opcode burns{' '}
            <Term def="A per-instruction fee. The program carries a fixed budget; if it runs out, execution halts. This is what stops contracts from looping forever.">
              gas
            </Term>{' '}
            - run out and it halts.
          </p>
          <p className="text-xs text-slate-400">
            Opcodes: PUSH n · ADD SUB MUL DIV · DUP SWAP DROP · EQ LT GT
          </p>
        </ExplainPanel>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {Object.keys(EXAMPLES).map((name) => (
            <Button
              key={name}
              variant="ghost"
              onClick={() => reload(EXAMPLES[name])}
              className="!px-3 !py-1 text-xs"
            >
              {name}
            </Button>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {/* Program with current-instruction highlight */}
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Program
            </label>
            {running || state.halted ? (
              <div className="mt-1 min-h-[160px] rounded-xl border border-slate-200 bg-ink p-3 font-mono text-xs leading-relaxed">
                {instrs.length === 0 ? (
                  <span className="text-slate-500">No instructions.</span>
                ) : (
                  instrs.map((ins, i) => (
                    <div
                      key={i}
                      className={`rounded px-2 py-0.5 ${
                        i === state.pc && !state.halted
                          ? 'bg-mining/30 text-mining'
                          : i < state.pc
                            ? 'text-emerald-400'
                            : 'text-slate-300'
                      }`}
                    >
                      <span className="mr-2 inline-block w-5 text-right text-slate-500">{i}</span>
                      {ins.raw}
                      <span className="ml-2 text-[10px] text-slate-500">{GAS[ins.op]}g</span>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <textarea
                value={source}
                onChange={(e) => reload(e.target.value)}
                rows={9}
                spellCheck={false}
                className="mt-1 w-full resize-none rounded-xl border border-slate-200 bg-ink px-3 py-2 font-mono text-xs leading-relaxed text-slate-100 outline-none focus:border-brand focus:ring-2 focus:ring-brand/30"
              />
            )}
            {parsed.error && (
              <p className="mt-1 text-xs font-medium text-red-600">{parsed.error}</p>
            )}
          </div>

          {/* The stack */}
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Stack {state.stack.length > 0 && <span className="text-slate-300">(top first)</span>}
            </label>
            <div className="mt-1 flex min-h-[160px] flex-col-reverse gap-1.5 rounded-xl border border-slate-200 bg-surface-muted p-3">
              <AnimatePresence mode="popLayout">
                {state.stack.length === 0 ? (
                  <span className="text-xs italic text-slate-400">empty</span>
                ) : (
                  state.stack.map((v, i) => (
                    <motion.div
                      key={`${i}-${v}`}
                      layout
                      initial={{ opacity: 0, scale: 0.8, y: -6 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      className={`rounded-lg px-3 py-1.5 text-center font-mono text-sm font-bold ${
                        i === state.stack.length - 1
                          ? 'bg-brand text-white'
                          : 'bg-white text-ink ring-1 ring-slate-200'
                      }`}
                    >
                      {v}
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Status row */}
        <div className="grid grid-cols-3 gap-2">
          <Stat label="Program counter" value={state.halted ? 'done' : `${state.pc}/${instrs.length}`} tone={state.halted ? 'valid' : 'brand'} />
          <Stat label="Gas used" value={`${gasUsed}/${GAS_LIMIT}`} tone={state.error === 'Out of gas.' ? 'invalid' : 'mining'} />
          <Stat label="Result" value={result !== undefined ? `${result}` : '-'} tone={result !== undefined ? 'valid' : 'neutral'} />
        </div>

        {(state.note || state.error) && (
          <div
            className={`rounded-xl px-3 py-2 text-sm font-medium ${
              state.error ? 'bg-invalid-soft text-red-700' : 'bg-surface-sunken text-ink-soft'
            }`}
          >
            {state.error ? `✗ ${state.error}` : state.note}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <Button variant="primary" onClick={doStep} disabled={state.halted || !!parsed.error}>
            <StepIcon /> Step
          </Button>
          <Button variant="amber" onClick={runAll} disabled={state.halted || !!parsed.error}>
            Run to end
          </Button>
          <Button variant="ghost" onClick={restart}>
            Restart
          </Button>
        </div>
      </div>
    </Sandbox>
  )
}

function StepIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 4l10 8-10 8z" />
      <path d="M19 5v14" />
    </svg>
  )
}
