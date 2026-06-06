import type { Strategy, Action, ConcreteAction, GenerationSnapshot } from './types';

const PAYOFF: Record<string, [number, number]> = {
  CC: [3, 3],
  CD: [0, 5],
  DC: [5, 0],
  DD: [1, 1],
};

function resolveAction(action: Action): ConcreteAction {
  return action === 'random'
    ? Math.random() < 0.5 ? 'cooperate' : 'defect'
    : action;
}

interface PlayerState {
  opponentHistory: ConcreteAction[];
  ownHistory: ConcreteAction[];
  lockedAction: ConcreteAction | null;
  lockedRoundsRemaining: number;
}

function makeState(): PlayerState {
  return { opponentHistory: [], ownHistory: [], lockedAction: null, lockedRoundsRemaining: 0 };
}

function getAction(strategy: Strategy, state: PlayerState, turn: number): ConcreteAction {
  // If locked in from a previous rule trigger, honour the lock
  if (state.lockedRoundsRemaining > 0) {
    state.lockedRoundsRemaining--;
    return state.lockedAction!;
  }

  let action: ConcreteAction = 'cooperate';
  let lockFor = 0;

  // Evaluate rules top-to-bottom; each later rule supersedes earlier ones
  for (const rule of strategy.rules) {
    if (rule.type === 'default') {
      action = resolveAction(rule.action);
      lockFor = 0;
    } else if (rule.type === 'if_partner_plays') {
      const { consecutiveTimes: n, partnerAction, responseAction, responseRounds } = rule;
      const hist = state.opponentHistory;
      if (hist.length >= n && hist.slice(-n).every(a => a === partnerAction)) {
        action = resolveAction(responseAction);
        lockFor = responseRounds - 1;
      }
    } else if (rule.type === 'every_n_turns') {
      const { n, responseAction, responseRounds } = rule;
      // Fires on turns n, 2n, 3n, ... (1-indexed)
      if (n > 0 && (turn + 1) % n === 0) {
        action = resolveAction(responseAction);
        lockFor = responseRounds - 1;
      }
    } else if (rule.type === 'last_outcome') {
      const myLast = state.ownHistory[state.ownHistory.length - 1];
      const theirLast = state.opponentHistory[state.opponentHistory.length - 1];
      if (myLast !== undefined && theirLast !== undefined) {
        const last = `${myLast === 'cooperate' ? 'C' : 'D'}${theirLast === 'cooperate' ? 'C' : 'D'}`;
        if (last === rule.outcome) {
          action = resolveAction(rule.responseAction);
          lockFor = rule.responseRounds - 1;
        }
      }
    }
  }

  if (lockFor > 0) {
    state.lockedAction = action;
    state.lockedRoundsRemaining = lockFor;
  }

  return action;
}

function playMatch(s1: Strategy, s2: Strategy, rounds: number): [number, number] {
  const st1 = makeState();
  const st2 = makeState();
  let score1 = 0;
  let score2 = 0;

  for (let t = 0; t < rounds; t++) {
    const a1 = getAction(s1, st1, t);
    const a2 = getAction(s2, st2, t);

    st1.opponentHistory.push(a2);
    st2.opponentHistory.push(a1);
    st1.ownHistory.push(a1);
    st2.ownHistory.push(a2);

    const key = `${a1 === 'cooperate' ? 'C' : 'D'}${a2 === 'cooperate' ? 'C' : 'D'}`;
    const [p1, p2] = PAYOFF[key];
    score1 += p1;
    score2 += p2;
  }

  return [score1 / rounds, score2 / rounds];
}

function evolve(strategies: Strategy[], populations: number[], rounds: number): number[] {
  const n = strategies.length;

  // Pairwise average payoffs: matchScores[i][j] = avg score for i when playing j
  const matchScores: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = i; j < n; j++) {
      const [si, sj] = playMatch(strategies[i], strategies[j], rounds);
      matchScores[i][j] = si;
      matchScores[j][i] = sj;
    }
  }

  // Fitness = population-weighted average payoff (replicator dynamics)
  const fitness = populations.map((_, i) =>
    strategies.reduce((sum, _, j) => sum + populations[j] * matchScores[i][j], 0)
  );

  const newPops = populations.map((p, i) => p * fitness[i]);
  const total = newPops.reduce((a, b) => a + b, 0);
  return total > 0 ? newPops.map(p => p / total) : [...populations];
}

export async function runSimulation(
  strategies: Strategy[],
  initialPopulations: number[],
  generations: number,
  roundsPerMatch: number,
  onGeneration: (snap: GenerationSnapshot) => void,
  shouldStop: () => boolean
): Promise<void> {
  let pops = [...initialPopulations];

  for (let gen = 0; gen <= generations; gen++) {
    if (shouldStop()) break;

    onGeneration({
      generation: gen,
      populations: Object.fromEntries(strategies.map((s, i) => [s.id, pops[i]])),
    });

    if (gen < generations) {
      pops = evolve(strategies, pops, roundsPerMatch);
      // Yield to the browser so React can re-render the chart
      await new Promise<void>(resolve => setTimeout(resolve, 0));
    }
  }
}
