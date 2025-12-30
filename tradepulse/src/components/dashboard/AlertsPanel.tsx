import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAlerts } from '../../hooks/useAlerts';
import type { Alert, CreateAlertRequest } from '../../services/api';

interface AlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateAlertRequest) => void;
  editAlert?: Alert | null;
  currentSymbol: string;
  currentPrice: number;
}

const AlertModal: React.FC<AlertModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  editAlert,
  currentSymbol,
  currentPrice,
}) => {
  const [symbol, setSymbol] = useState(editAlert?.symbol || currentSymbol);
  const [condition, setCondition] = useState<'above' | 'below'>(
    (editAlert?.condition as 'above' | 'below') || 'above'
  );
  const [price, setPrice] = useState(editAlert?.price?.toString() || currentPrice.toString());

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      symbol,
      condition,
      price: parseFloat(price),
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-[#0b1221] border border-white/10 rounded-xl p-6 w-full max-w-md shadow-2xl"
        >
          <h2 className="text-lg font-bold text-white mb-4">
            {editAlert ? 'Edit Alert' : 'Create Price Alert'}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Symbol */}
            <div className="space-y-1.5">
              <label className="text-xs text-slate-500 uppercase tracking-wide">Symbol</label>
              <input
                type="text"
                value={symbol}
                onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                className="w-full bg-[#050911] border border-white/10 rounded-lg px-4 py-2.5 text-white font-mono focus:outline-none focus:border-cyan-500/50"
              />
            </div>

            {/* Condition */}
            <div className="space-y-1.5">
              <label className="text-xs text-slate-500 uppercase tracking-wide">Condition</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setCondition('above')}
                  className={`py-2.5 rounded-lg font-medium text-sm transition-all ${
                    condition === 'above'
                      ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                      : 'bg-white/5 text-slate-400 border border-transparent hover:bg-white/10'
                  }`}
                >
                  Price Above ↑
                </button>
                <button
                  type="button"
                  onClick={() => setCondition('below')}
                  className={`py-2.5 rounded-lg font-medium text-sm transition-all ${
                    condition === 'below'
                      ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                      : 'bg-white/5 text-slate-400 border border-transparent hover:bg-white/10'
                  }`}
                >
                  Price Below ↓
                </button>
              </div>
            </div>

            {/* Price */}
            <div className="space-y-1.5">
              <label className="text-xs text-slate-500 uppercase tracking-wide">Target Price (USDT)</label>
              <input
                type="number"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full bg-[#050911] border border-white/10 rounded-lg px-4 py-2.5 text-white font-mono focus:outline-none focus:border-cyan-500/50"
              />
              <div className="text-xs text-slate-500">
                Current: ${currentPrice.toLocaleString()}
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 bg-white/5 text-slate-300 rounded-lg hover:bg-white/10 transition-colors"
              >
                Cancel
              </button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                className="flex-1 py-2.5 bg-gradient-to-r from-cyan-500 to-cyan-400 text-[#050911] font-bold rounded-lg shadow-lg shadow-cyan-500/25"
              >
                {editAlert ? 'Update' : 'Create Alert'}
              </motion.button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

// Main Alerts Panel
interface AlertsPanelProps {
  symbol: string;
  currentPrice: number;
}

const AlertsPanel: React.FC<AlertsPanelProps> = ({ symbol, currentPrice }) => {
  const { alerts, loading, createAlert, updateAlert, deleteAlert } = useAlerts();
  const [showModal, setShowModal] = useState(false);
  const [editingAlert, setEditingAlert] = useState<Alert | null>(null);

  const handleCreateAlert = async (data: CreateAlertRequest) => {
    await createAlert(data);
  };

  const handleToggleAlert = async (alert: Alert) => {
    await updateAlert(alert.id, { is_active: !alert.is_active });
  };

  const handleDeleteAlert = async (id: string) => {
    await deleteAlert(id);
  };

  const getConditionIcon = (condition: string) => {
    return condition === 'above' || condition === 'cross_above' ? '↑' : '↓';
  };

  const getConditionColor = (condition: string) => {
    return condition === 'above' || condition === 'cross_above' ? 'text-green-400' : 'text-red-400';
  };

  return (
    <div className="h-full flex flex-col bg-[#0b1221]/60 rounded-xl border border-white/5 overflow-hidden">
      {/* Header */}
      <div className="p-3 border-b border-white/5 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
          <svg className="w-4 h-4 text-cyan-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 01-3.46 0" />
          </svg>
          Price Alerts
          {alerts.length > 0 && (
            <span className="text-[10px] bg-cyan-500/20 text-cyan-400 px-1.5 py-0.5 rounded-full">
              {alerts.length}
            </span>
          )}
        </h3>
        <button
          onClick={() => {
            setEditingAlert(null);
            setShowModal(true);
          }}
          className="p-1.5 text-cyan-400 hover:bg-cyan-500/10 rounded transition-colors"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>
      </div>

      {/* Alerts List */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="w-6 h-6 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : alerts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-slate-500">
            <svg className="w-10 h-10 mb-2 opacity-50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
              <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 01-3.46 0" />
            </svg>
            <span className="text-xs">No alerts set</span>
            <button
              onClick={() => setShowModal(true)}
              className="mt-2 text-xs text-cyan-400 hover:text-cyan-300"
            >
              Create your first alert
            </button>
          </div>
        ) : (
          <div className="divide-y divide-white/5">
            {alerts.map((alert) => (
              <motion.div
                key={alert.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className={`p-3 flex items-center gap-3 hover:bg-white/5 transition-colors ${
                  !alert.is_active ? 'opacity-50' : ''
                }`}
              >
                {/* Condition Icon */}
                <div className={`text-lg ${getConditionColor(alert.condition)}`}>
                  {getConditionIcon(alert.condition)}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-white text-sm">{alert.symbol}</span>
                    {alert.is_triggered && (
                      <span className="text-[10px] bg-yellow-500/20 text-yellow-400 px-1.5 py-0.5 rounded">
                        TRIGGERED
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500">
                    {alert.condition === 'above' ? 'Above' : 'Below'}{' '}
                    <span className="text-white font-mono">${alert.price.toLocaleString()}</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleToggleAlert(alert)}
                    className={`p-1.5 rounded transition-colors ${
                      alert.is_active
                        ? 'text-green-400 hover:bg-green-500/10'
                        : 'text-slate-500 hover:bg-white/10'
                    }`}
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      {alert.is_active ? (
                        <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
                      ) : (
                        <circle cx="12" cy="12" r="10" />
                      )}
                      {alert.is_active && <polyline points="22,4 12,14.01 9,11.01" />}
                    </svg>
                  </button>
                  <button
                    onClick={() => handleDeleteAlert(alert.id)}
                    className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded transition-colors"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="3,6 5,6 21,6" />
                      <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                    </svg>
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Modal */}
      <AlertModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onSubmit={handleCreateAlert}
        editAlert={editingAlert}
        currentSymbol={symbol}
        currentPrice={currentPrice}
      />
    </div>
  );
};

export default AlertsPanel;
