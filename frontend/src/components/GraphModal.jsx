import React, { useEffect, useState } from 'react';
import { X, Download } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import axios from 'axios';
import { format } from 'date-fns';

export default function GraphModal({ config, onClose }) {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                let url = '';
                if (config.type === 'isp') {
                    url = '/api/isp-metrics?limit=100'; // Get last 100
                } else {
                    url = `/api/websites/${config.id}/history?limit=100`;
                }
                const res = await axios.get(url);
                // Reverse to show oldest to newest
                setData([...res.data].reverse());
            } catch (e) {
                console.error(e);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [config]);

    const CustomTooltip = ({ active, payload, label }) => {
        if (active && payload && payload.length) {
            return (
                <div className="bg-neutral-900 border border-neutral-700 p-3 rounded-lg shadow-xl text-xs">
                    <p className="text-neutral-400 mb-1">{format(new Date(label), 'MMM d, HH:mm')}</p>
                    {payload.map((entry, idx) => (
                        <p key={idx} style={{ color: entry.color }}>
                            {entry.name}: {entry.value?.toFixed(1)} {entry.unit}
                        </p>
                    ))}
                </div>
            );
        }
        return null;
    };

    const exportToCSV = () => {
        if (data.length === 0) return;

        let csvContent = '';
        let filename = '';

        if (config.type === 'isp') {
            // ISP metrics CSV
            csvContent = 'Timestamp,Download (Mbps),Upload (Mbps),Latency (ms),Packet Loss (%)\n';
            data.forEach(row => {
                const timestamp = new Date(row.timestamp).toLocaleString();
                const download = row.download_speed !== null ? row.download_speed.toFixed(2) : '';
                const upload = row.upload_speed !== null ? row.upload_speed.toFixed(2) : '';
                const latency = row.latency !== null ? row.latency.toFixed(2) : '';
                const packetLoss = row.packet_loss !== null ? row.packet_loss.toFixed(2) : '';
                csvContent += `"${timestamp}",${download},${upload},${latency},${packetLoss}\n`;
            });
            filename = `isp-metrics-${new Date().toISOString().split('T')[0]}.csv`;
        } else {
            // Website latency CSV
            csvContent = 'Timestamp,Latency (ms),Status\n';
            data.forEach(row => {
                const timestamp = new Date(row.timestamp).toLocaleString();
                const latency = row.latency !== null ? row.latency.toFixed(2) : '';
                const status = row.is_up ? 'Up' : 'Down';
                csvContent += `"${timestamp}",${latency},${status}\n`;
            });
            const websiteName = config.name ? config.name.replace(/[^a-z0-9]/gi, '-').toLowerCase() : 'website';
            filename = `${websiteName}-latency-${new Date().toISOString().split('T')[0]}.csv`;
        }

        // Create blob and download
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="bg-neutral-900 border border-neutral-800 rounded-xl shadow-2xl w-full max-w-4xl h-[80vh] flex flex-col overflow-hidden animate-in fade-in zoom-in duration-200">
                <div className="flex items-center justify-between p-4 border-b border-neutral-800">
                    <h3 className="font-semibold text-lg text-neutral-200">
                        {config.type === 'isp' ? 'ISP Performance History' : `${config.name || 'Website'} - Latency History`}
                    </h3>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={exportToCSV}
                            className="p-2 hover:bg-neutral-800 rounded-lg text-neutral-400 hover:text-emerald-400 transition-colors"
                            title="Export to CSV"
                            disabled={data.length === 0}
                        >
                            <Download size={18} />
                        </button>
                        <button onClick={onClose} className="text-neutral-400 hover:text-white transition-colors">
                            <X size={20} />
                        </button>
                    </div>
                </div>

                <div className="flex-1 p-4 min-h-0">
                    {loading ? (
                        <div className="h-full flex items-center justify-center text-neutral-500">Loading data...</div>
                    ) : data.length === 0 ? (
                        <div className="h-full flex items-center justify-center text-neutral-500">No data available</div>
                    ) : (
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={data}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                                <XAxis
                                    dataKey="timestamp"
                                    tickFormatter={(unixTime) => format(new Date(unixTime), 'HH:mm')}
                                    stroke="#555"
                                    fontSize={12}
                                />
                                <YAxis stroke="#555" fontSize={12} />
                                <Tooltip content={<CustomTooltip />} />
                                <Legend />

                                {config.type === 'isp' ? (
                                    <>
                                        <Line type="monotone" dataKey="download_speed" name="Download" stroke="#10b981" strokeWidth={2} dot={true} unit="Mbps" connectNulls={true} />
                                        <Line type="monotone" dataKey="upload_speed" name="Upload" stroke="#3b82f6" strokeWidth={2} dot={true} unit="Mbps" connectNulls={true} />
                                        <Line type="monotone" dataKey="latency" name="Ping" stroke="#f59e0b" strokeWidth={2} dot={false} unit="ms" />
                                    </>
                                ) : (
                                    <Line type="monotone" dataKey="latency" name="Latency" stroke="#8b5cf6" strokeWidth={2} dot={false} unit="ms" />
                                )}
                            </LineChart>
                        </ResponsiveContainer>
                    )}
                </div>
            </div>
        </div>
    );
}
