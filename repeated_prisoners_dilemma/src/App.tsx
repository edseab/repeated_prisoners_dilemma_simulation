import { useState, useRef, useCallback } from 'react';
import type { Strategy, GenerationSnapshot, Action } from './types';
import StrategyRow from './components/StrategyRow';
import PopulationGraph from './components/PopulationGraph';
import { runSimulation } from './simulation';

const PALETTE = [
  '#3b82f6', '#ef4444', '#22c55e', '#f59e0b',
  '#8b5cf6', '#06b6d4', '#ec4899', '#84cc16',
  '#f97316', '#14b8a6', '#a855f7', '#e11d48',
  '#0ea5e9', '#d97706', '#4ade80',
];

const ROUNDS_PER_MATCH = 200;

function makeStrategy(index: number, percentage: number): Strategy {
  return {
    id: crypto.randomUUID(),
    name: `Strategy ${index + 1}`,
    color: PALETTE[index % PALETTE.length],
    percentage,
    rules: [
      { id: crypto.randomUUID(), type: 'default', action: 'random' as Action },
    ],
  };
}

function getStrategyLabel(strategy: Strategy, index: number): string {
  return strategy.name.trim() || `Strategy ${index + 1}`;
}

export default function App() {
  const [strategies, setStrategies] = useState<Strategy[]>([
    makeStrategy(0, 100),
  ]);
  const [numGenerations, setNumGenerations] = useState(40);
  const [isRunning, setIsRunning] = useState(false);
  const [generationData, setGenerationData] = useState<GenerationSnapshot[]>([]);
  const stopRef = useRef(false);

  // Snapshot strategy IDs+colors at run time so graph stays stable even if
  // user edits strategies after stopping mid-run
  const runStrategiesRef = useRef<Strategy[]>([]);

  const totalPct = strategies.reduce((s, st) => s + st.percentage, 0);
  const isValid = Math.abs(totalPct - 100) < 0.5 && strategies.length >= 2;

  const addStrategy = useCallback(() => {
    setStrategies(prev => {
      const n = prev.length + 1;
      const pct = 100 / n;
      return [
        ...prev.map(s => ({ ...s, percentage: pct })),
        makeStrategy(prev.length, pct),
      ];
    });
  }, []);

  const updateStrategy = useCallback((id: string, updated: Strategy) => {
    setStrategies(prev => prev.map(s => s.id === id ? updated : s));
  }, []);

  const deleteStrategy = useCallback((id: string) => {
    setStrategies(prev => {
      const next = prev.filter(s => s.id !== id);
      if (next.length === 0) return next;
      const pct = 100 / next.length;
      return next.map(s => ({ ...s, percentage: pct }));
    });
  }, []);

  const handleRun = async () => {
    if (!isValid) return;
    stopRef.current = false;
    setGenerationData([]);

    // Snapshot strategies so the graph remains correct even if state changes
    const snapshot = strategies.map(s => ({ ...s, rules: [...s.rules] }));
    runStrategiesRef.current = snapshot;

    setIsRunning(true);
    const initialPops = snapshot.map(s => s.percentage / 100);

    await runSimulation(
      snapshot,
      initialPops,
      numGenerations,
      ROUNDS_PER_MATCH,
      snap => setGenerationData(prev => [...prev, snap]),
      () => stopRef.current,
    );

    setIsRunning(false);
  };

  const handleStop = () => { stopRef.current = true; };

  const graphStrategies = isRunning || generationData.length > 0
    ? runStrategiesRef.current
    : strategies;

  const strategyLabels = Object.fromEntries(
    graphStrategies.map((s, i) => [s.id, getStrategyLabel(s, i)])
  );

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight">Repeated Prisoner's Dilemma</h1>
          <p className="text-gray-500 text-sm mt-1">
            Axelrod–Hamilton evolutionary simulation · {ROUNDS_PER_MATCH} rounds per match · round robin
          </p>
          <p className="text-gray-600 text-xs mt-1">
            Payoff matrix: CC = 3/3 · CD = 0/5 · DC = 5/0 · DD = 1/1 (row player / column player)
          </p>
        </div>

        {/* Top config */}
        <div className="flex items-center gap-3 mb-8 bg-gray-900 rounded-lg px-4 py-3 border border-gray-700">
          <label className="text-sm text-gray-400">Number of generations:</label>
          <input
            type="number"
            min={1}
            max={1000}
            value={numGenerations}
            onChange={e => setNumGenerations(Math.max(1, parseInt(e.target.value) || 1))}
            disabled={isRunning}
            className="w-24 bg-gray-800 border border-gray-600 rounded px-2 py-1 text-sm disabled:opacity-50"
          />
        </div>

        {/* Strategy rows */}
        <div className="space-y-3 mb-4">
          {strategies.map((strategy, index) => (
            <StrategyRow
              key={strategy.id}
              strategy={strategy}
              index={index}
              onChange={updated => updateStrategy(strategy.id, updated)}
              onDelete={() => deleteStrategy(strategy.id)}
              isOnly={strategies.length === 1}
              disabled={isRunning}
            />
          ))}
        </div>

        {/* Add strategy + validation */}
        <div className="flex items-center gap-4 mb-8">
          <button
            onClick={addStrategy}
            disabled={isRunning}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 disabled:opacity-40 disabled:cursor-not-allowed rounded text-sm font-medium"
          >
            + Add Strategy
          </button>
          {strategies.length < 2 && (
            <span className="text-yellow-500 text-sm">Add at least 2 strategies to run a simulation.</span>
          )}
          {strategies.length >= 2 && Math.abs(totalPct - 100) > 0.5 && (
            <span className="text-red-400 text-sm">
              Percentages sum to {totalPct.toFixed(1)}% — must equal 100%.
            </span>
          )}
        </div>

        {/* Run / Stop */}
        <div className="mb-10">
          {!isRunning ? (
            <button
              onClick={handleRun}
              disabled={!isValid}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed rounded font-medium text-sm"
            >
              Run Simulation
            </button>
          ) : (
            <button
              onClick={handleStop}
              className="px-6 py-2.5 bg-red-600 hover:bg-red-500 rounded font-medium text-sm"
            >
              Stop
            </button>
          )}
        </div>

        {/* Graph */}
        {generationData.length > 0 && (
          <PopulationGraph
            data={generationData}
            strategies={graphStrategies}
            strategyLabels={strategyLabels}
          />
        )}

      </div>
    </div>
  );
}
