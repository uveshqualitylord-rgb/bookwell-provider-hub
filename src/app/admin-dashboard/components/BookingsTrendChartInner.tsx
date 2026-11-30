'use client';

import React from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

interface TrendPoint {
  day: string;
  bookings: number;
  cancelled: number;
}

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { dataKey: string; value: number }[];
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const booked = payload.find((p) => p.dataKey === 'bookings')?.value ?? 0;
  const cancelled = payload.find((p) => p.dataKey === 'cancelled')?.value ?? 0;
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 shadow-lg">
      <p className="text-xs font-semibold text-muted-foreground">{label}</p>
      <p className="text-sm font-extrabold text-primary tabular">{booked} booked</p>
      <p className="text-sm font-bold text-destructive tabular">
        {cancelled} cancelled ({booked > 0 ? Math.round((cancelled / booked) * 100) : 0}%)
      </p>
    </div>
  );
}

export default function BookingsTrendChartInner({ data: dailyBookings }: { data: TrendPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={dailyBookings} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <defs>
          <linearGradient id="fillBooked" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.35} />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity={0.02} />
          </linearGradient>
          <linearGradient id="fillCancelled" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--destructive)" stopOpacity={0.3} />
            <stop offset="100%" stopColor="var(--destructive)" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
        <XAxis
          dataKey="day"
          tickLine={false}
          axisLine={false}
          interval={2}
          tick={{ fill: 'var(--muted-foreground)', fontSize: 11, fontWeight: 600 }}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
        />
        <Tooltip content={<ChartTooltip />} />
        <Area
          type="monotone"
          dataKey="bookings"
          stroke="var(--primary)"
          strokeWidth={2.5}
          fill="url(#fillBooked)"
        />
        <Area
          type="monotone"
          dataKey="cancelled"
          stroke="var(--destructive)"
          strokeWidth={2}
          fill="url(#fillCancelled)"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}