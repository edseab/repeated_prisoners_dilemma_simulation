import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import type { GenerationSnapshot, Strategy } from '../types';

interface Props {
  data: GenerationSnapshot[];
  strategies: Strategy[];
  strategyLabels: Record<string, string>;
}

export default function PopulationGraph({ data, strategies, strategyLabels }: Props) {
  const chartData = data.map(snap => {
    const point: Record<string, number> = { generation: snap.generation };
    for (const s of strategies) {
      point[s.id] = parseFloat(((snap.populations[s.id] ?? 0) * 100).toFixed(2));
    }
    return point;
  });

  return (
    <div className="bg-gray-900 rounded-lg p-4 border border-gray-700">
      <h2 className="text-base font-semibold mb-4 text-gray-300">Population Share Over Generations</h2>
      <ResponsiveContainer width="100%" height={400}>
        <LineChart data={chartData} margin={{ top: 5, right: 20, left: 10, bottom: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
          <XAxis
            dataKey="generation"
            tick={{ fill: '#9ca3af', fontSize: 12 }}
            label={{ value: 'Generation', position: 'insideBottom', offset: -10, fill: '#6b7280', fontSize: 12 }}
          />
          <YAxis
            domain={[0, 100]}
            tickFormatter={v => `${v}%`}
            tick={{ fill: '#9ca3af', fontSize: 12 }}
            width={45}
          />
          <Tooltip
            contentStyle={{
              background: '#111827',
              border: '1px solid #374151',
              borderRadius: '6px',
              fontSize: 12,
            }}
            formatter={(value, name) => [
              typeof value === 'number' ? `${value.toFixed(1)}%` : String(value ?? ''),
              typeof name === 'string' ? (strategyLabels[name] ?? name) : String(name ?? ''),
            ]}
            labelFormatter={v => `Generation ${v}`}
          />
          <Legend
            formatter={value => strategyLabels[value] ?? value}
            wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
          />
          {strategies.map(s => (
            <Line
              key={s.id}
              type="monotone"
              dataKey={s.id}
              stroke={s.color}
              dot={false}
              strokeWidth={2}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
