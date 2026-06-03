// A tiny stack-based virtual machine, in the spirit of the EVM and Bitcoin
// Script. Programs are lists of instructions that push and combine integers on a
// stack. Each step costs "gas", so an infinite or expensive program eventually
// runs out - the same mechanism that stops smart contracts from running forever.

export type OpCode =
  | 'PUSH'
  | 'ADD'
  | 'SUB'
  | 'MUL'
  | 'DIV'
  | 'DUP'
  | 'SWAP'
  | 'DROP'
  | 'EQ'
  | 'LT'
  | 'GT'

export interface Instr {
  op: OpCode
  arg?: number
  /** The original source line, for display. */
  raw: string
}

export interface VMState {
  stack: number[]
  pc: number
  gas: number
  halted: boolean
  error?: string
  /** Human-readable note about what the last step did. */
  note?: string
}

/** Gas price per opcode - arithmetic costs more than plain stack shuffling. */
export const GAS: Record<OpCode, number> = {
  PUSH: 3,
  ADD: 5,
  SUB: 5,
  MUL: 5,
  DIV: 5,
  DUP: 2,
  SWAP: 2,
  DROP: 2,
  EQ: 4,
  LT: 4,
  GT: 4,
}

const BINARY: OpCode[] = ['ADD', 'SUB', 'MUL', 'DIV', 'EQ', 'LT', 'GT']

/** Parse program text (one instruction per line) into instructions. */
export function parseProgram(source: string): { instrs: Instr[]; error?: string } {
  const instrs: Instr[] = []
  const lines = source.split('\n')
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i]
    const trimmed = raw.trim()
    if (trimmed === '' || trimmed.startsWith('#')) continue
    const [opToken, argToken] = trimmed.split(/\s+/)
    const op = opToken.toUpperCase() as OpCode
    if (!(op in GAS)) {
      return { instrs, error: `Line ${i + 1}: unknown opcode "${opToken}"` }
    }
    if (op === 'PUSH') {
      const arg = Number(argToken)
      if (argToken === undefined || !Number.isInteger(arg)) {
        return { instrs, error: `Line ${i + 1}: PUSH needs an integer argument` }
      }
      instrs.push({ op, arg, raw: trimmed })
    } else {
      instrs.push({ op, raw: trimmed })
    }
  }
  return { instrs }
}

export function initialState(gasLimit: number): VMState {
  return { stack: [], pc: 0, gas: gasLimit, halted: false }
}

/** Execute a single instruction, returning the next state (never mutates). */
export function step(instrs: Instr[], state: VMState): VMState {
  if (state.halted) return state
  if (state.pc >= instrs.length) {
    return { ...state, halted: true, note: 'Program finished.' }
  }
  const instr = instrs[state.pc]
  const cost = GAS[instr.op]
  if (state.gas < cost) {
    return { ...state, halted: true, error: 'Out of gas.' }
  }

  const stack = [...state.stack]
  const next: VMState = { ...state, stack, gas: state.gas - cost, pc: state.pc + 1 }

  const needTwo = BINARY.includes(instr.op)
  if (needTwo && stack.length < 2) {
    return { ...state, halted: true, error: `Stack underflow at ${instr.op}.` }
  }

  switch (instr.op) {
    case 'PUSH':
      stack.push(instr.arg!)
      next.note = `PUSH ${instr.arg}`
      break
    case 'ADD': {
      const b = stack.pop()!, a = stack.pop()!
      stack.push(a + b)
      next.note = `${a} + ${b} = ${a + b}`
      break
    }
    case 'SUB': {
      const b = stack.pop()!, a = stack.pop()!
      stack.push(a - b)
      next.note = `${a} - ${b} = ${a - b}`
      break
    }
    case 'MUL': {
      const b = stack.pop()!, a = stack.pop()!
      stack.push(a * b)
      next.note = `${a} × ${b} = ${a * b}`
      break
    }
    case 'DIV': {
      const b = stack.pop()!, a = stack.pop()!
      if (b === 0) return { ...state, halted: true, error: 'Division by zero.' }
      stack.push(Math.trunc(a / b))
      next.note = `${a} ÷ ${b} = ${Math.trunc(a / b)}`
      break
    }
    case 'DUP': {
      if (stack.length < 1) return { ...state, halted: true, error: 'Stack underflow at DUP.' }
      stack.push(stack[stack.length - 1])
      next.note = `duplicated ${stack[stack.length - 1]}`
      break
    }
    case 'SWAP': {
      if (stack.length < 2) return { ...state, halted: true, error: 'Stack underflow at SWAP.' }
      const n = stack.length
      ;[stack[n - 1], stack[n - 2]] = [stack[n - 2], stack[n - 1]]
      next.note = 'swapped top two'
      break
    }
    case 'DROP': {
      if (stack.length < 1) return { ...state, halted: true, error: 'Stack underflow at DROP.' }
      const d = stack.pop()!
      next.note = `dropped ${d}`
      break
    }
    case 'EQ': {
      const b = stack.pop()!, a = stack.pop()!
      stack.push(a === b ? 1 : 0)
      next.note = `${a} == ${b} → ${a === b ? 1 : 0}`
      break
    }
    case 'LT': {
      const b = stack.pop()!, a = stack.pop()!
      stack.push(a < b ? 1 : 0)
      next.note = `${a} < ${b} → ${a < b ? 1 : 0}`
      break
    }
    case 'GT': {
      const b = stack.pop()!, a = stack.pop()!
      stack.push(a > b ? 1 : 0)
      next.note = `${a} > ${b} → ${a > b ? 1 : 0}`
      break
    }
  }

  if (next.pc >= instrs.length) {
    next.halted = true
  }
  return next
}

/** Run a program to completion (or failure), returning the final state. */
export function run(instrs: Instr[], gasLimit: number): VMState {
  let state = initialState(gasLimit)
  let guard = 0
  while (!state.halted && guard++ < 10_000) {
    state = step(instrs, state)
  }
  return state
}
