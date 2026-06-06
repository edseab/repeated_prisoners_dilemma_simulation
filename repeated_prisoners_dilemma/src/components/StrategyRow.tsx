import type { Strategy, Rule, DefaultRule, ConditionalRule, IfPartnerPlaysRule, LastOutcomeRule, Outcome, Action, ConcreteAction } from '../types';

interface Props {
  strategy: Strategy;
  index: number;
  onChange: (updated: Strategy) => void;
  onDelete: () => void;
  isOnly: boolean;
  disabled: boolean;
}

export default function StrategyRow({ strategy, index, onChange, onDelete, isOnly, disabled }: Props) {
  const defaultRule = strategy.rules[0] as DefaultRule;
  const conditionalRules = strategy.rules.slice(1) as ConditionalRule[];

  const update = (patch: Partial<Strategy>) => onChange({ ...strategy, ...patch });

  const updateDefaultAction = (action: Action) => {
    update({ rules: [{ ...defaultRule, action }, ...conditionalRules] });
  };

  const addRule = () => {
    const newRule: IfPartnerPlaysRule = {
      id: crypto.randomUUID(),
      type: 'if_partner_plays',
      partnerAction: 'defect',
      consecutiveTimes: 1,
      responseAction: 'defect',
      responseRounds: 1,
    };
    update({ rules: [...strategy.rules, newRule] });
  };

  const updateRule = (ruleId: string, updated: Rule) => {
    update({ rules: strategy.rules.map(r => r.id === ruleId ? updated : r) });
  };

  const deleteRule = (ruleId: string) => {
    update({ rules: strategy.rules.filter(r => r.id !== ruleId) });
  };

  return (
    <div
      className="rounded-lg p-4 border border-gray-700"
      style={{ borderLeftColor: strategy.color, borderLeftWidth: 4 }}
    >
      {/* Header: color + name + percentage + delete */}
      <div className="flex items-center gap-3 mb-3 flex-wrap">
        <input
          type="color"
          value={strategy.color}
          onChange={e => update({ color: e.target.value })}
          disabled={disabled}
          className="w-8 h-8 rounded cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          title="Pick strategy color"
        />
        <input
          type="text"
          value={strategy.name}
          onChange={e => update({ name: e.target.value })}
          disabled={disabled}
          placeholder={`Strategy ${index + 1}`}
          className="w-40 bg-gray-800 border border-gray-600 rounded px-2 py-1 text-sm disabled:opacity-50"
        />
        <div className="flex items-center gap-1">
          <input
            type="number"
            min={0}
            max={100}
            step={1}
            value={parseFloat(strategy.percentage.toFixed(1))}
            onChange={e => update({ percentage: parseFloat(e.target.value) || 0 })}
            disabled={isOnly || disabled}
            className="w-20 bg-gray-800 border border-gray-600 rounded px-2 py-1 text-sm text-right disabled:opacity-50"
          />
          <span className="text-gray-400 text-sm">%</span>
        </div>
        {!isOnly && (
          <button
            onClick={onDelete}
            disabled={disabled}
            className="ml-auto text-gray-600 hover:text-red-400 text-lg leading-none disabled:opacity-30 disabled:cursor-not-allowed"
            title="Delete strategy"
          >
            ×
          </button>
        )}
      </div>

      {/* Default rule */}
      <div className="flex items-center gap-2 text-sm mb-2">
        <span className="text-gray-400 w-24 shrink-0">Default play</span>
        <ActionSelect value={defaultRule.action} onChange={updateDefaultAction} disabled={disabled} />
      </div>

      {/* Conditional rules */}
      <div className="space-y-2">
        {conditionalRules.map(rule => (
          <ConditionalRuleRow
            key={rule.id}
            rule={rule}
            onChange={updated => updateRule(rule.id, updated)}
            onDelete={() => deleteRule(rule.id)}
            disabled={disabled}
          />
        ))}
      </div>

      <div className="mt-3 flex items-center gap-2">
        <button
          onClick={addRule}
          disabled={disabled}
          className="text-xs text-blue-400 hover:text-blue-300 disabled:opacity-30 disabled:cursor-not-allowed"
        >
          + Add Rule
        </button>
        <span className="text-xs text-gray-600">(takes precedence over all previous rules)</span>
      </div>
    </div>
  );
}

function ActionSelect({
  value,
  onChange,
  disabled,
}: {
  value: Action;
  onChange: (a: Action) => void;
  disabled?: boolean;
}) {
  return (
    <select
      value={value}
      onChange={e => onChange(e.target.value as Action)}
      disabled={disabled}
      className="bg-gray-800 border border-gray-600 rounded px-2 py-1 text-sm disabled:opacity-50"
    >
      <option value="cooperate">Cooperate</option>
      <option value="defect">Defect</option>
      <option value="random">Random</option>
    </select>
  );
}

function OutcomeSelect({
  value,
  onChange,
  disabled,
}: {
  value: Outcome;
  onChange: (o: Outcome) => void;
  disabled?: boolean;
}) {
  return (
    <select
      value={value}
      onChange={e => onChange(e.target.value as Outcome)}
      disabled={disabled}
      className="bg-gray-800 border border-gray-600 rounded px-2 py-1 text-sm disabled:opacity-50"
    >
      <option value="CC">CC — both cooperated</option>
      <option value="CD">CD — I cooperated, they defected</option>
      <option value="DC">DC — I defected, they cooperated</option>
      <option value="DD">DD — both defected</option>
    </select>
  );
}

function ConcreteActionSelect({
  value,
  onChange,
  disabled,
}: {
  value: ConcreteAction;
  onChange: (a: ConcreteAction) => void;
  disabled?: boolean;
}) {
  return (
    <select
      value={value}
      onChange={e => onChange(e.target.value as ConcreteAction)}
      disabled={disabled}
      className="bg-gray-800 border border-gray-600 rounded px-2 py-1 text-sm disabled:opacity-50"
    >
      <option value="cooperate">Cooperate</option>
      <option value="defect">Defect</option>
    </select>
  );
}

function IntInput({
  value,
  onChange,
  min = 1,
  max = 999,
  disabled,
}: {
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  disabled?: boolean;
}) {
  return (
    <input
      type="number"
      min={min}
      max={max}
      value={value}
      onChange={e => {
        const v = parseInt(e.target.value);
        if (!isNaN(v)) onChange(Math.max(min, Math.min(max, v)));
      }}
      disabled={disabled}
      className="w-16 bg-gray-800 border border-gray-600 rounded px-2 py-1 text-sm text-center disabled:opacity-50"
    />
  );
}

function ConditionalRuleRow({
  rule,
  onChange,
  onDelete,
  disabled,
}: {
  rule: ConditionalRule;
  onChange: (updated: ConditionalRule) => void;
  onDelete: () => void;
  disabled: boolean;
}) {
  const handleTypeChange = (newType: ConditionalRule['type']) => {
    if (newType === rule.type) return;
    if (newType === 'if_partner_plays') {
      onChange({
        id: rule.id,
        type: 'if_partner_plays',
        partnerAction: 'defect',
        consecutiveTimes: 1,
        responseAction: rule.responseAction,
        responseRounds: rule.responseRounds,
      });
    } else if (newType === 'every_n_turns') {
      onChange({
        id: rule.id,
        type: 'every_n_turns',
        n: 5,
        responseAction: rule.responseAction,
        responseRounds: rule.responseRounds,
      });
    } else {
      onChange({
        id: rule.id,
        type: 'last_outcome',
        outcome: 'CD',
        responseAction: rule.responseAction,
        responseRounds: rule.responseRounds,
      });
    }
  };

  return (
    <div className="flex items-center gap-2 flex-wrap text-sm bg-gray-900 rounded px-3 py-2 border border-gray-700">
      <select
        value={rule.type}
        onChange={e => handleTypeChange(e.target.value as ConditionalRule['type'])}
        disabled={disabled}
        className="bg-gray-800 border border-gray-600 rounded px-2 py-1 text-sm disabled:opacity-50"
      >
        <option value="if_partner_plays">If partner plays:</option>
        <option value="every_n_turns">Every N turns:</option>
        <option value="last_outcome">If last round was:</option>
      </select>

      {rule.type === 'if_partner_plays' && (
        <>
          <ConcreteActionSelect
            value={rule.partnerAction}
            onChange={v => onChange({ ...rule, partnerAction: v })}
            disabled={disabled}
          />
          <span className="text-gray-500">for</span>
          <IntInput
            value={rule.consecutiveTimes}
            onChange={v => onChange({ ...rule, consecutiveTimes: v })}
            disabled={disabled}
          />
          <span className="text-gray-500">consecutive turns,</span>
        </>
      )}

      {rule.type === 'every_n_turns' && (
        <>
          <span className="text-gray-500">every</span>
          <IntInput
            value={rule.n}
            onChange={v => onChange({ ...rule, n: v })}
            disabled={disabled}
          />
          <span className="text-gray-500">turns,</span>
        </>
      )}

      {rule.type === 'last_outcome' && (
        <OutcomeSelect
          value={rule.outcome}
          onChange={v => onChange({ ...rule, outcome: v } as LastOutcomeRule)}
          disabled={disabled}
        />
      )}

      <span className="text-gray-500">play</span>
      <ActionSelect
        value={rule.responseAction}
        onChange={v => onChange({ ...rule, responseAction: v })}
        disabled={disabled}
      />
      <span className="text-gray-500">for</span>
      <IntInput
        value={rule.responseRounds}
        onChange={v => onChange({ ...rule, responseRounds: v })}
        disabled={disabled}
      />
      <span className="text-gray-500">rounds</span>

      <button
        onClick={onDelete}
        disabled={disabled}
        className="ml-auto text-gray-600 hover:text-red-400 text-lg leading-none disabled:opacity-30 disabled:cursor-not-allowed"
        title="Delete rule"
      >
        ×
      </button>
    </div>
  );
}
