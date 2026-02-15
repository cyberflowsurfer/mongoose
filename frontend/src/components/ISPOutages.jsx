import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { AlertTriangle, Clock, CheckCircle } from 'lucide-react';
import { format, formatDuration, intervalToDuration } from 'date-fns';

export default function ISPOutages() {
    const [outages, setOutages] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchOutages = async () => {
        try {
            const res = await axios.get('/api/outages?limit=5');
            setOutages(res.data);
        } catch (e) {
            console.error("Failed to fetch outages", e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOutages();
        const interval = setInterval(fetchOutages, 10000); // Poll every 10s
        return () => clearInterval(interval);
    }, []);

    const formatOutageDuration = (seconds) => {
        if (!seconds) return 'Ongoing';
        const duration = intervalToDuration({ start: 0, end: seconds * 1000 });
        // Format nicely e.g. "2h 5m 30s" or "30s"
        const parts = [];
        if (duration.hours) parts.push(`${duration.hours}h`);
        if (duration.minutes) parts.push(`${duration.minutes}m`);
        if (duration.seconds) parts.push(`${duration.seconds}s`);
        return parts.join(' ') || '< 1s';
    };

    // Removed early return to always show the panel
    // if (!outages.length && !loading) return null;

    return (
        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6">
            <h2 className="text-lg font-semibold flex items-center gap-2 text-neutral-300 mb-4">
                <AlertTriangle size={20} className="text-red-400" />
                ISP Outages
            </h2>

            {outages.length === 0 ? (
                <div className="flex items-center gap-2 text-emerald-500/80 text-sm p-3 bg-emerald-500/5 rounded-lg border border-emerald-500/10">
                    <CheckCircle size={16} />
                    No recent outages recorded.
                </div>
            ) : (
                <div className="overflow-hidden rounded-lg border border-neutral-800">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-neutral-800/50 text-neutral-400">
                            <tr>
                                <th className="p-3 font-medium">Start Time</th>
                                <th className="p-3 font-medium">End Time</th>
                                <th className="p-3 font-medium">Duration</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-800 bg-neutral-900/50">
                            {outages.map((outage) => (
                                <tr key={outage.id} className="hover:bg-neutral-800/30">
                                    <td className="p-3 text-neutral-300">
                                        {format(new Date(outage.start_time), 'MMM d, HH:mm:ss')}
                                    </td>
                                    <td className="p-3 text-neutral-300">
                                        {outage.end_time ? format(new Date(outage.end_time), 'HH:mm:ss') : <span className="text-red-400 font-medium animate-pulse">Ongoing</span>}
                                    </td>
                                    <td className="p-3 font-mono text-neutral-400">
                                        {outage.end_time ? formatOutageDuration(outage.duration_seconds) : '-'}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
