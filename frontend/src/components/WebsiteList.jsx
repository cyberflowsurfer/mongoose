import React from 'react';
import { Globe, BarChart2, Trash2, CheckCircle, XCircle, Route } from 'lucide-react';
import clsx from 'clsx';

export default function WebsiteList({ websites, onDelete, onViewGraph, onViewTraceroute }) {
    if (!websites || websites.length === 0) {
        return (
            <div className="text-center p-8 border border-dashed border-neutral-800 rounded-lg text-neutral-500">
                No websites monitored. Add one to start tracking.
            </div>
        );
    }

    // Helper to format date
    const formatTime = (isoString) => {
        if (!isoString) return 'Never';
        return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    return (
        <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
                <thead>
                    <tr className="text-neutral-500 text-sm border-b border-neutral-800">
                        <th className="py-4 font-medium pl-6 w-32">Status</th>
                        <th className="py-4 font-medium min-w-[300px]">Website</th>
                        <th className="py-4 font-medium w-48">Latency</th>
                        <th className="py-4 font-medium text-right pr-6 w-32">Actions</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800">
                    {websites.map(({ website, latest_status }) => (
                        <tr key={website.id} className="group hover:bg-neutral-800/30 transition-colors">
                            <td className="py-4 pl-6">
                                {latest_status?.is_up ? (
                                    <div className="flex items-center gap-2 text-emerald-400 text-sm font-medium">
                                        <CheckCircle size={18} />
                                        <span className="hidden sm:inline">Up</span>
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-2 text-red-400 text-sm font-medium">
                                        <XCircle size={18} />
                                        <span className="hidden sm:inline">Down</span>
                                    </div>
                                )}
                            </td>
                            <td className="py-4">
                                <div className="flex items-center gap-4">
                                    <div className="p-2 bg-neutral-800 rounded-lg">
                                        <Globe size={20} className="text-neutral-400" />
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="font-medium text-neutral-200 text-base">{website.name}</span>
                                        <a href={website.url} target="_blank" rel="noopener noreferrer" className="text-sm text-neutral-500 hover:text-blue-400 truncate max-w-[300px] transition-colors">
                                            {website.url}
                                        </a>
                                    </div>
                                </div>
                            </td>
                            <td className="py-4 font-mono text-neutral-300">
                                <div className="flex items-center gap-2">
                                    <span className="text-lg">{latest_status?.latency ? latest_status.latency.toFixed(0) : '--'}</span>
                                    <span className="text-sm text-neutral-500">ms</span>
                                </div>
                                <div className="text-xs text-neutral-600 mt-1">
                                    Last check: {formatTime(latest_status?.timestamp)}
                                </div>
                            </td>
                            <td className="py-4 text-right pr-6">
                                <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button
                                        onClick={() => onViewGraph(website.id, website.name)}
                                        className="p-2 hover:bg-neutral-800 rounded-lg text-neutral-400 hover:text-blue-400 transition-colors"
                                        title="View History"
                                    >
                                        <BarChart2 size={18} />
                                    </button>
                                    <button
                                        onClick={() => onViewTraceroute(website.id, website.name)}
                                        className="p-2 hover:bg-neutral-800 rounded-lg text-neutral-400 hover:text-purple-400 transition-colors"
                                        title="Traceroute"
                                    >
                                        <Route size={18} />
                                    </button>
                                    <button
                                        onClick={() => onDelete(website.id)}
                                        className="p-2 hover:bg-neutral-800 rounded-lg text-neutral-400 hover:text-red-400 transition-colors"
                                        title="Delete"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
