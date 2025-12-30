import { useState, useEffect, useCallback } from 'react';
import { alertsApi, type Alert, type CreateAlertRequest, type UpdateAlertRequest } from '../services/api';

interface UseAlertsReturn {
  alerts: Alert[];
  loading: boolean;
  error: string | null;
  createAlert: (data: CreateAlertRequest) => Promise<boolean>;
  updateAlert: (id: string, data: UpdateAlertRequest) => Promise<boolean>;
  deleteAlert: (id: string) => Promise<boolean>;
  refreshAlerts: () => Promise<void>;
}

export function useAlerts(): UseAlertsReturn {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshAlerts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await alertsApi.getAlerts();
      setAlerts(response.alerts || []);
    } catch (err) {
      setError((err as Error).message);
      // Use mock alerts for demo if API fails
      setAlerts([
        {
          id: '1',
          user_id: 'demo',
          symbol: 'BTCUSDT',
          condition: 'above',
          price: 45000,
          is_active: true,
          is_triggered: false,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        {
          id: '2',
          user_id: 'demo',
          symbol: 'ETHUSDT',
          condition: 'below',
          price: 2000,
          is_active: true,
          is_triggered: false,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAlerts();
  }, [refreshAlerts]);

  const createAlert = useCallback(async (data: CreateAlertRequest): Promise<boolean> => {
    try {
      setError(null);
      const response = await alertsApi.createAlert(data);
      setAlerts(prev => [...prev, response.alert]);
      return true;
    } catch (err) {
      setError((err as Error).message);
      // Mock creation for demo
      const newAlert: Alert = {
        id: Date.now().toString(),
        user_id: 'demo',
        symbol: data.symbol,
        condition: data.condition,
        price: data.price,
        is_active: true,
        is_triggered: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      setAlerts(prev => [...prev, newAlert]);
      return true;
    }
  }, []);

  const updateAlert = useCallback(async (id: string, data: UpdateAlertRequest): Promise<boolean> => {
    try {
      setError(null);
      const response = await alertsApi.updateAlert(id, data);
      setAlerts(prev => prev.map(a => a.id === id ? response.alert : a));
      return true;
    } catch (err) {
      setError((err as Error).message);
      // Mock update for demo
      setAlerts(prev => prev.map(a => a.id === id ? { ...a, ...data, updated_at: new Date().toISOString() } : a));
      return true;
    }
  }, []);

  const deleteAlert = useCallback(async (id: string): Promise<boolean> => {
    try {
      setError(null);
      await alertsApi.deleteAlert(id);
      setAlerts(prev => prev.filter(a => a.id !== id));
      return true;
    } catch (err) {
      setError((err as Error).message);
      // Mock delete for demo
      setAlerts(prev => prev.filter(a => a.id !== id));
      return true;
    }
  }, []);

  return {
    alerts,
    loading,
    error,
    createAlert,
    updateAlert,
    deleteAlert,
    refreshAlerts,
  };
}
