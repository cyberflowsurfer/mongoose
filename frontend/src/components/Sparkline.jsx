import React from 'react';
import { AreaChart, Area, ResponsiveContainer, YAxis } from 'recharts';

export default function Sparkline({ data, height = 40, color = "#10b981", dataKey = "value" }) {
    if (!data || data.length === 0) return null;

    // Calculate min/max for better domain scaling? Or just let recharts handle it.
    // We want a subtle chart.

    return (
        <div style={{ height }} className="w-32 sm:w-48 ml-auto mr-4 opacity-70 hover:opacity-100 transition-opacity">
            <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data}>
                    <defs>
                        <linearGradient id={`gradient-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={color} stopOpacity={0.3} />
                            <stop offset="95%" stopColor={color} stopOpacity={0} />
                        </linearGradient>
                    </defs>
                    <YAxis hide domain={['auto', 'auto']} />
                    <Area
                        type="monotone"
                        dataKey={dataKey}
                        stroke={color}
                        fillOpacity={1}
                        fill={`url(#gradient-${dataKey})`}
                        strokeWidth={2}
                        dot={false}
                    />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
}
