import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Activity, Rat, Settings, BarChart3, Plus, Trash2, Globe, Wifi, WifiOff, ArrowDown, ArrowUp } from 'lucide-react';
import ISPMetrics from './components/ISPMetrics';
import ISPOutages from './components/ISPOutages';
import WebsiteList from './components/WebsiteList';
import SettingsModal from './components/SettingsModal';
import GraphModal from './components/GraphModal';
import TracerouteModal from './components/TracerouteModal';
import AddWebsiteModal from './components/AddWebsiteModal';

import Sparkline from './components/Sparkline';

function App() {
  const [ispMetrics, setIspMetrics] = useState(null);
  const [ispHistory, setIspHistory] = useState([]); // [NEW]
  const [speedtestTimestamp, setSpeedtestTimestamp] = useState(null);
  const [websites, setWebsites] = useState([]);
  const [collectionStartDate, setCollectionStartDate] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showGraph, setShowGraph] = useState(null); // 'isp' or websiteId
  const [showTraceroute, setShowTraceroute] = useState(null); // { id, name }
  const [showAddWebsite, setShowAddWebsite] = useState(false);

  useEffect(() => {
    fetchDashboardData();
    fetchCollectionStartDate();
    const interval = setInterval(fetchDashboardData, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchDashboardData = async () => {
    try {
      const res = await axios.get('/api/dashboard-stats');
      setIspMetrics(res.data.isp_latest);
      setSpeedtestTimestamp(res.data.speedtest_timestamp);
      setWebsites(res.data.websites);

      // Fetch history for sparkline (could be optimized to not fetch every 5s if heavy)
      // For now, let's just fetch it.
      const historyRes = await axios.get('/api/isp-metrics?limit=50');
      // Reverse because API returns desc, simple charts usually want asc time
      setIspHistory(historyRes.data.reverse());
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    }
  };

  const fetchCollectionStartDate = async () => {
    try {
      const res = await axios.get('/api/metrics/start-date');
      setCollectionStartDate(res.data.start_date);
    } catch (error) {
      console.error("Error fetching start date:", error);
    }
  };

  const handleClearMetrics = async () => {
    if (!confirm("Delete all collected metrics? This will clear all ISP performance data, website history, and outage records. Monitored websites will be preserved.")) {
      return;
    }

    try {
      await axios.delete('/api/metrics/clear');
      setCollectionStartDate(null);
      fetchDashboardData();
      fetchCollectionStartDate();
    } catch (error) {
      alert("Failed to clear metrics");
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 p-6 font-sans">
      <header className="max-w-7xl mx-auto flex items-center justify-between mb-8 border-b border-neutral-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-400">
            <Rat size={32} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">
              Mongoose
            </h1>
            {collectionStartDate && (
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs text-neutral-500">
                  Data collection started: {new Date(collectionStartDate).toLocaleString()}
                </span>
                <button
                  onClick={handleClearMetrics}
                  className="text-xs px-2 py-0.5 bg-red-500/10 text-red-400 hover:bg-red-500/20 rounded border border-red-500/30 transition-colors"
                >
                  Delete
                </button>
              </div>
            )}
          </div>
        </div>
        <div className="text-lg font-bold text-neutral-400">
          Network Monitor
        </div>
      </header>

      <main className="max-w-7xl mx-auto grid gap-6">
        {/* ISP Metrics Section */}
        <section className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 relative overflow-hidden">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-4 flex-1">
              <h2 className="text-lg font-semibold flex items-center gap-2 text-neutral-300">
                <Activity size={20} className="text-blue-400" />
                ISP Metrics
              </h2>
              {/* Sparkline for Latency */}
              <Sparkline
                data={ispHistory.map(m => ({ value: m.latency }))}
                color="#fbbf24" // Amber for latency
                height={30}
              />
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setShowGraph({ type: 'isp', name: 'ISP' })}
                className="p-2 hover:bg-neutral-800 rounded-lg transition-colors text-neutral-400 hover:text-white"
                title="View History"
              >
                <BarChart3 size={18} />
              </button>
              <button
                onClick={() => setShowSettings(true)}
                className="p-2 hover:bg-neutral-800 rounded-lg transition-colors text-neutral-400 hover:text-white"
                title="Configure Settings"
              >
                <Settings size={18} />
              </button>
            </div>
          </div>

          <ISPMetrics data={ispMetrics} speedtestTimestamp={speedtestTimestamp} />
        </section>

        {/* ISP Outages Section */}
        <ISPOutages />

        {/* Website Monitoring Section */}
        <section className="bg-neutral-900 border border-neutral-800 rounded-xl p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-lg font-semibold flex items-center gap-2 text-neutral-300">
              <Globe size={20} className="text-purple-400" />
              Monitored Websites
            </h2>
            <button
              onClick={() => setShowAddWebsite(true)}
              className="p-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition-colors"
              title="Add Website"
            >
              <Plus size={18} />
            </button>
          </div>

          <WebsiteList
            websites={websites}
            onDelete={(id) => {
              if (confirm("Delete this website?")) {
                axios.delete(`/api/websites/${id}`)
                  .then(() => {
                    fetchDashboardData();
                  })
                  .catch(err => {
                    console.error("Delete failed:", err);
                    alert("Failed to delete website");
                  });
              }
            }}
            onViewGraph={(id, name) => setShowGraph({ type: 'website', id, name })}
            onViewTraceroute={(id, name) => setShowTraceroute({ id, name })}
          />
        </section>
      </main>

      {/* Modals */}
      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
      {showGraph && <GraphModal config={showGraph} onClose={() => setShowGraph(null)} />}
      {showTraceroute && <TracerouteModal websiteId={showTraceroute.id} websiteName={showTraceroute.name} onClose={() => setShowTraceroute(null)} />}
      {showAddWebsite && <AddWebsiteModal onClose={() => setShowAddWebsite(false)} onSuccess={fetchDashboardData} />}
    </div>
  );
}

export default App;
