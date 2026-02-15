import React, { useState } from 'react';
import { X } from 'lucide-react';
import axios from 'axios';

export default function AddWebsiteModal({ onClose, onSuccess }) {
    const [url, setUrl] = useState('');
    const [name, setName] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const validateUrl = (urlString) => {
        try {
            const urlObj = new URL(urlString);
            // Must be http or https
            if (!['http:', 'https:'].includes(urlObj.protocol)) {
                return 'URL must use http:// or https://';
            }
            // Must have a hostname
            if (!urlObj.hostname) {
                return 'Invalid URL format';
            }
            return null;
        } catch (e) {
            return 'Invalid URL format. Include http:// or https://';
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        // Validate URL
        const urlError = validateUrl(url);
        if (urlError) {
            setError(urlError);
            return;
        }

        // Auto-generate name from URL if not provided
        let finalName = name.trim();
        if (!finalName) {
            try {
                const urlObj = new URL(url);
                finalName = urlObj.hostname;
            } catch (e) {
                finalName = 'Website';
            }
        }

        setLoading(true);
        try {
            await axios.post('/api/websites', { url: url.trim(), name: finalName });
            onSuccess();
            onClose();
        } catch (err) {
            setError(err.response?.data?.detail || 'Failed to add website');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="bg-neutral-900 border border-neutral-800 rounded-xl shadow-2xl w-full max-w-md animate-in fade-in zoom-in duration-200">
                <div className="flex items-center justify-between p-4 border-b border-neutral-800">
                    <h3 className="font-semibold text-lg text-neutral-200">Add Website to Monitor</h3>
                    <button onClick={onClose} className="text-neutral-400 hover:text-white transition-colors">
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-4 space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-neutral-300 mb-2">
                            Website URL <span className="text-red-400">*</span>
                        </label>
                        <input
                            type="text"
                            value={url}
                            onChange={(e) => setUrl(e.target.value)}
                            placeholder="https://example.com"
                            className="w-full px-3 py-2 bg-neutral-800 border border-neutral-700 rounded-lg text-neutral-100 placeholder-neutral-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                            autoFocus
                        />
                        <p className="text-xs text-neutral-500 mt-1">Include http:// or https://</p>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-neutral-300 mb-2">
                            Display Name <span className="text-neutral-500">(optional)</span>
                        </label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Auto-generated from URL"
                            className="w-full px-3 py-2 bg-neutral-800 border border-neutral-700 rounded-lg text-neutral-100 placeholder-neutral-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                        />
                    </div>

                    {error && (
                        <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
                            {error}
                        </div>
                    )}

                    <div className="flex gap-2 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 px-4 py-2 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 rounded-lg transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading || !url.trim()}
                            className="flex-1 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loading ? 'Adding...' : 'Add Website'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
