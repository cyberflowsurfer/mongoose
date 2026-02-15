import React from 'react';
import { X } from 'lucide-react';

export default function SettingsModal({ onClose }) {
    // TODO: Fetch settings from backend or local storage and implement update
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="bg-neutral-900 border border-neutral-800 rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
                <div className="flex items-center justify-between p-4 border-b border-neutral-800">
                    <h3 className="font-semibold text-lg text-neutral-200">Settings</h3>
                    <button onClick={onClose} className="text-neutral-400 hover:text-white transition-colors">
                        <X size={20} />
                    </button>
                </div>

                <div className="p-6 space-y-4">
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-neutral-400">ISP Speedtest Interval (minutes)</label>
                        <input type="number" defaultValue={60} className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-2.5 text-neutral-200 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500" />
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-neutral-400">ISP Connectivity Check Interval (minutes)</label>
                        <input type="number" defaultValue={5} className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-2.5 text-neutral-200 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500" />
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-neutral-400">Website Ping Interval (minutes)</label>
                        <input type="number" defaultValue={5} className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-2.5 text-neutral-200 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500" />
                    </div>

                    <div className="pt-4 flex justify-end gap-3">
                        <button onClick={onClose} className="px-4 py-2 rounded-lg hover:bg-neutral-800 text-neutral-400 text-sm font-medium">Cancel</button>
                        <button onClick={onClose} className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium">Save Changes</button>
                    </div>
                </div>
            </div>
        </div>
    );
}
