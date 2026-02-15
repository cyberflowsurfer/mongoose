import React from 'react';
import { ArrowDown, ArrowUp, Zap, AlertTriangle, Activity } from 'lucide-react';
import clsx from 'clsx';

const MetricCard = ({ label, value, unit, icon: Icon, colorClass, subValue }) => (
    <div className="bg-neutral-800/50 p-4 rounded-xl border border-neutral-700/50 flex items-center justify-between hover:border-neutral-600 transition-colors">
        <div>
            <div className="text-neutral-500 text-sm font-medium mb-1">{label}</div>
            <div className="text-2xl font-bold text-neutral-100 font-mono">
                {value} <span className="text-base font-normal text-neutral-500">{unit}</span>
            </div>
            {subValue && <div className={clsx("text-xs mt-1", subValue.includes("Outage") ? "text-red-400" : "text-neutral-500")}>{subValue}</div>}
        </div>
        <div className={clsx("p-3 rounded-lg bg-opacity-10", colorClass)}>
            <Icon size={24} />
        </div>
    </div>
);

export default function ISPMetrics({ data, speedtestTimestamp }) {
    // Helper to format time in user's local timezone
    const formatTime = (isoString) => {
        if (!isoString) return 'Never';
        return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    if (!data) return (
        <div className="flex items-center justify-center p-8 text-neutral-500 gap-2">
            <Activity className="animate-pulse" />
            <span>Gathering initial metrics...</span>
        </div>
    );

    const lastSpeedtest = speedtestTimestamp ? `Last check: ${formatTime(speedtestTimestamp)}` : null;

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
            <MetricCard
                label="Download"
                value={data.download_speed ? data.download_speed.toFixed(1) : '--'}
                unit="Mbps"
                icon={ArrowDown}
                colorClass="text-emerald-400 bg-emerald-500/10"
                subValue={lastSpeedtest}
            />
            <MetricCard
                label="Upload"
                value={data.upload_speed ? data.upload_speed.toFixed(1) : '--'}
                unit="Mbps"
                icon={ArrowUp}
                colorClass="text-blue-400 bg-blue-500/10"
                subValue={lastSpeedtest}
            />
            <MetricCard
                label="Latency"
                value={data.latency ? data.latency.toFixed(0) : '--'}
                unit="ms"
                icon={Zap}
                colorClass="text-amber-400 bg-amber-500/10"
            />
            <MetricCard
                label="Packet Loss"
                value={data.packet_loss !== null ? data.packet_loss.toFixed(1) : '0'}
                unit="%"
                icon={AlertTriangle}
                colorClass={data.packet_loss > 0 || data.is_outage ? "text-red-400 bg-red-500/10" : "text-neutral-400 bg-neutral-500/10"}
                subValue={data.is_outage ? "Outage Detected" : "Status Normal"}
            />
        </div>
    );
}
