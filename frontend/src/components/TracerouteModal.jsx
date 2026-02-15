import React, { useEffect, useState } from 'react';
import { X, MapPin, Clock, Server } from 'lucide-react';
import axios from 'axios';

export default function TracerouteModal({ websiteId, websiteName, onClose }) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchTraceroute = async () => {
            try {
                const res = await axios.get(`/api/websites/${websiteId}/traceroute`);
                setData(res.data);
            } catch (e) {
                console.error(e);
                setError(e.response?.data?.detail || 'Failed to execute traceroute');
            } finally {
                setLoading(false);
            }
        };
        fetchTraceroute();
    }, [websiteId]);

    const getLatencyColor = (latency) => {
        if (!latency) return 'text-neutral-500';
        if (latency < 50) return 'text-emerald-400';
        if (latency < 100) return 'text-yellow-400';
        return 'text-red-400';
    };

    const getLatencyBg = (latency) => {
        if (!latency) return 'bg-neutral-800';
        if (latency < 50) return 'bg-emerald-500/10 border-emerald-500/30';
        if (latency < 100) return 'bg-yellow-500/10 border-yellow-500/30';
        return 'bg-red-500/10 border-red-500/30';
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="bg-neutral-900 border border-neutral-800 rounded-xl shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden animate-in fade-in zoom-in duration-200">
                <div className="flex items-center justify-between p-4 border-b border-neutral-800">
                    <div>
                        <h3 className="font-semibold text-lg text-neutral-200">
                            Network Path Trace
                        </h3>
                        <p className="text-sm text-neutral-500 mt-1">{websiteName}</p>
                    </div>
                    <button onClick={onClose} className="text-neutral-400 hover:text-white transition-colors">
                        <X size={20} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4">
                    {loading ? (
                        <div className="h-64 flex flex-col items-center justify-center text-neutral-500">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mb-3"></div>
                            <p>Tracing route to {websiteName}...</p>
                            <p className="text-xs mt-1">This may take up to 60 seconds</p>
                        </div>
                    ) : error ? (
                        <div className="h-64 flex items-center justify-center">
                            <div className="text-center">
                                <p className="text-red-400 mb-2">Error executing traceroute</p>
                                <p className="text-sm text-neutral-500">{error}</p>
                            </div>
                        </div>
                    ) : data && !data.completed ? (
                        <div className="h-64 flex items-center justify-center">
                            <div className="text-center">
                                <p className="text-yellow-400 mb-2">Traceroute incomplete</p>
                                <p className="text-sm text-neutral-500">{data.error || 'Unknown error'}</p>
                            </div>
                        </div>
                    ) : data && data.hops.length === 0 ? (
                        <div className="h-64 flex items-center justify-center text-neutral-500">
                            No route data available
                        </div>
                    ) : (
                        <div className="space-y-3">
                            <div className="text-sm text-neutral-400 mb-4">
                                <span className="font-medium text-neutral-300">{data?.total_hops || 0}</span> hops to <span className="font-medium text-neutral-300">{data?.domain}</span>
                            </div>

                            {data?.hops.map((hop, idx) => (
                                <div key={idx} className="relative">
                                    <div className={`border rounded-lg p-4 transition-all hover:border-neutral-600 ${getLatencyBg(hop.latency)}`}>
                                        <div className="flex items-start justify-between gap-4">
                                            <div className="flex items-start gap-3 flex-1 min-w-0">
                                                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-neutral-800 flex items-center justify-center text-sm font-medium text-neutral-400">
                                                    {hop.hop}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <Server size={14} className="text-neutral-500 flex-shrink-0" />
                                                        <span className="font-medium text-neutral-200 truncate">
                                                            {hop.hostname || 'Unknown'}
                                                        </span>
                                                    </div>
                                                    {hop.ip && hop.ip !== hop.hostname && (
                                                        <div className="flex items-center gap-2 text-sm text-neutral-500">
                                                            <MapPin size={12} className="flex-shrink-0" />
                                                            <span className="font-mono">{hop.ip}</span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="flex-shrink-0">
                                                {hop.latency !== null ? (
                                                    <div className={`flex items-center gap-1.5 font-mono ${getLatencyColor(hop.latency)}`}>
                                                        <Clock size={14} />
                                                        <span className="text-lg font-semibold">{hop.latency.toFixed(1)}</span>
                                                        <span className="text-xs">ms</span>
                                                    </div>
                                                ) : (
                                                    <div className="text-neutral-600 text-sm">
                                                        * * *
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Connector arrow */}
                                    {idx < (data?.hops.length || 0) - 1 && (
                                        <div className="flex justify-center py-1">
                                            <div className="text-neutral-700">↓</div>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
