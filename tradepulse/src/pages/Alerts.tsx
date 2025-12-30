import React, { useState } from 'react';
import { motion } from 'framer-motion';
import Sidebar from '../components/dashboard/Sidebar';
import DashboardHeader from '../components/dashboard/DashboardHeader';
import AlertsPanel from '../components/dashboard/AlertsPanel';
import { useAlerts } from '../hooks/useAlerts';
import type { Alert } from '../services/api';

const Alerts: React.FC = () => {
  const { alerts, loading, createAlert, updateAlert, deleteAlert } = useAlerts();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [filter, setFilter] = useState<'all' | 'active' | 'triggered'>('all');

  const filteredAlerts = alerts.filter(alert => {
    if (filter === 'active') return alert.is_active && !alert.is_triggered;
    if (filter === 'triggered') return alert.is_triggered;
    return true;
  });

  const getConditionLabel = (condition: string) => {
    switch (condition) {
      case 'above': return 'Price Above';
      case 'below': return 'Price Below';
      case 'cross_above': return 'Cross Above';
      case 'cross_below': return 'Cross Below';
      default: return condition;
    }
  };

  return (
    <div className="h-screen w-full bg-[#050911] text-white flex overflow-hidden">
      <Sidebar />

      <div className="flex-1 flex flex-col overflow-hidden">
        <DashboardHeader symbol="Alerts" price={0} change24h={0} />

        <div className="flex-1 p-6 overflow-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-white mb-1">Price Alerts</h1>
              <p className="text-slate-400 text-sm">Get notified when prices hit your targets</p>
            </div>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setShowCreateModal(true)}
              className="px-4 py-2.5 bg-gradient-to-r from-cyan-500 to-cyan-400 text-[#050911] font-bold rounded-lg shadow-lg shadow-cyan-500/25 flex items-center gap-2"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              Create Alert
            </motion.button>
          </div>

          {/* Filter Tabs */}
          <div className="flex gap-2 mb-6">
            {(['all', 'active', 'triggered'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-2 text-sm font-medium rounded-lg transition-all capitalize ${
                  filter === f
                    ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                    : 'bg-white/5 text-slate-400 hover:text-white hover:bg-white/10'
                }`}
              >
                {f}
                {f !== 'all' && (
                  <span className="ml-2 text-[10px] bg-white/10 px-1.5 py-0.5 rounded-full">
                    {alerts.filter(a => f === 'active' ? a.is_active && !a.is_triggered : a.is_triggered).length}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Alerts Grid */}
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : filteredAlerts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-500">
              <svg className="w-16 h-16 mb-4 opacity-50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 01-3.46 0" />
              </svg>
              <h3 className="text-lg font-medium text-slate-300 mb-1">No alerts found</h3>
              <p className="text-sm">Create your first price alert to get started</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredAlerts.map((alert) => (
                <motion.div
                  key={alert.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`bg-[#0b1221]/60 rounded-xl border p-4 ${
                    alert.is_triggered
                      ? 'border-yellow-500/30 bg-yellow-500/5'
                      : alert.is_active
                      ? 'border-white/10'
                      : 'border-white/5 opacity-60'
                  }`}
                >
                  {/* Header */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                        alert.symbol === 'BTCUSDT' ? 'bg-orange-500/20 text-orange-400' :
                        alert.symbol === 'ETHUSDT' ? 'bg-purple-500/20 text-purple-400' :
                        'bg-cyan-500/20 text-cyan-400'
                      }`}>
                        {alert.symbol.charAt(0)}
                      </div>
                      <span className="font-semibold text-white">{alert.symbol}</span>
                    </div>
                    {alert.is_triggered && (
                      <span className="text-[10px] bg-yellow-500/20 text-yellow-400 px-2 py-1 rounded font-bold">
                        TRIGGERED
                      </span>
                    )}
                  </div>

                  {/* Condition */}
                  <div className="mb-4">
                    <div className="text-xs text-slate-500 mb-1">{getConditionLabel(alert.condition)}</div>
                    <div className="text-2xl font-bold font-mono text-white">
                      ${alert.price.toLocaleString()}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => updateAlert(alert.id, { is_active: !alert.is_active })}
                      className={`flex-1 py-2 text-xs font-medium rounded-lg transition-colors ${
                        alert.is_active
                          ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                          : 'bg-white/5 text-slate-400 hover:bg-white/10'
                      }`}
                    >
                      {alert.is_active ? 'Active' : 'Paused'}
                    </button>
                    <button
                      onClick={() => deleteAlert(alert.id)}
                      className="px-3 py-2 text-xs bg-red-500/10 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Create Panel on the right */}
      <div className="w-72 flex-shrink-0 border-l border-white/5 p-4">
        <AlertsPanel symbol="BTCUSDT" currentPrice={42000} />
      </div>
    </div>
  );
};

export default Alerts;
