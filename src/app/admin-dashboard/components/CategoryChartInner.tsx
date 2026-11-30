'use client';

import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts';

interface CategoryPoint {
  category: string;
  bookings: number;
}

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: { value: number }[]; label?: string }) {
  const value = payload?.[0]?.value;
  if (!active || value === undefined) return null;
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 shadow-lg">
      <p className="text-xs font-semibold text-muted-foreground">{label}</p>
      <p className="text-sm font-extrabold text-card-foreground tabular">
        {value.toLocaleString('en-US')} bookings
      </p>
    </div>
  );
}

export default function CategoryChartInner({ data: points }: { data: CategoryPoint[] }) {
  const data = points.map((d) => ({ ...d, id: `cv-${d.category}` }));
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" horizontal={false} />
        <XAxis type="number" hide />
        <YAxis
          type="category"
          dataKey="category"
          width={112}
          tickLine={false}
          axisLine={false}
          tick={{ fill: 'var(--muted-foreground)', fontSize: 11, fontWeight: 600 }}
        />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: 'var(--muted)' }} />
        <Bar dataKey="bookings" radius={[0, 6, 6, 0]} barSize={20}>
          {data.map((d, i) => (
            <Cell
              key={d.id}
              fill={i === data.length - 1 ? 'var(--warning)' : i === 0 ? 'var(--primary)' : 'var(--accent)'}
              fillOpacity={i === 0 ? 1 : i === data.length - 1 ? 0.9 : 0.85 - i * 0.08}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}