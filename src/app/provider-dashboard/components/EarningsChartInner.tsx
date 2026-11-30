'use client';

import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts';

interface EarningsPoint {
  week: string;
  earnings: number;
}

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: { value: number }[]; label?: string }) {
  const value = payload?.[0]?.value;
  if (!active || value === undefined) return null;
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 shadow-lg">
      <p className="text-xs font-semibold text-muted-foreground">Week of {label}</p>
      <p className="text-sm font-extrabold text-card-foreground tabular">${value.toLocaleString('en-US')}</p>
    </div>
  );
}

export default function EarningsChartInner({ data: points }: { data: EarningsPoint[] }) {
  const data = points.map((d) => ({ ...d, id: `earn-${d.week}` }));
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 4, left: -8, bottom: 0 }}>
        <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
        <XAxis
          dataKey="week"
          tickLine={false}
          axisLine={false}
          tick={{ fill: 'var(--muted-foreground)', fontSize: 11, fontWeight: 600 }}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          tickFormatter={(v: number) => `$${v}`}
          tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
        />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: 'var(--muted)' }} />
        <Bar dataKey="earnings" radius={[6, 6, 0, 0]} barSize={28}>
          {data.map((d, i) => (
            <Cell
              key={d.id}
              fill={i === data.length - 1 ? 'var(--primary)' : 'var(--accent)'}
              fillOpacity={i === data.length - 1 ? 1 : 0.7}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}