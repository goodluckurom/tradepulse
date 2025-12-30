import React, { useState } from 'react';
import { motion } from 'framer-motion';
import Sidebar from '../components/dashboard/Sidebar';
import DashboardHeader from '../components/dashboard/DashboardHeader';
import { useAuth } from '../context/AuthContext';

type SettingsTab = 'profile' | 'security' | 'notifications' | 'appearance';

const Settings: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');
  const [name, setName] = useState(user?.name || '');
  const [email] = useState(user?.email || '');
  const [notifications, setNotifications] = useState({
    priceAlerts: true,
    orderFills: true,
    newsletter: false,
    sound: true,
  });
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  const tabs: { id: SettingsTab; label: string; icon: React.ReactNode }[] = [
    {
      id: 'profile',
      label: 'Profile',
      icon: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
      ),
    },
    {
      id: 'security',
      label: 'Security',
      icon: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0110 0v4" />
        </svg>
      ),
    },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 01-3.46 0" />
        </svg>
      ),
    },
    {
      id: 'appearance',
      label: 'Appearance',
      icon: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="12" cy="12" r="5" />
          <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
        </svg>
      ),
    },
  ];

  const handleSave = () => {
    // Would call API here
    console.log('Saving settings...');
  };

  return (
    <div className="h-screen w-full bg-[#050911] text-white flex overflow-hidden">
      <Sidebar />

      <div className="flex-1 flex flex-col overflow-hidden">
        <DashboardHeader symbol="Settings" price={0} change24h={0} />

        <div className="flex-1 p-6 overflow-auto">
          <div className="max-w-4xl mx-auto">
            {/* Header */}
            <div className="mb-8">
              <h1 className="text-2xl font-bold text-white mb-2">Settings</h1>
              <p className="text-slate-400 text-sm">Manage your account preferences</p>
            </div>

            <div className="flex gap-6">
              {/* Tabs Sidebar */}
              <div className="w-48 flex-shrink-0">
                <nav className="space-y-1">
                  {tabs.map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
                        activeTab === tab.id
                          ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                          : 'text-slate-400 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      {tab.icon}
                      {tab.label}
                    </button>
                  ))}
                </nav>
              </div>

              {/* Content */}
              <div className="flex-1">
                <div className="bg-[#0b1221]/60 rounded-xl border border-white/5 p-6">
                  {activeTab === 'profile' && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="space-y-6"
                    >
                      <h2 className="text-lg font-semibold text-white mb-4">Profile Information</h2>
                      
                      {/* Avatar */}
                      <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-cyan-400 to-purple-500 flex items-center justify-center text-2xl font-bold">
                          {user?.name?.charAt(0).toUpperCase() || 'U'}
                        </div>
                        <button className="px-4 py-2 text-sm bg-white/5 text-white rounded-lg hover:bg-white/10 transition-colors">
                          Change Avatar
                        </button>
                      </div>

                      {/* Name */}
                      <div className="space-y-1.5">
                        <label className="text-xs text-slate-500 uppercase tracking-wide">Display Name</label>
                        <input
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full bg-[#050911] border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-cyan-500/50"
                        />
                      </div>

                      {/* Email */}
                      <div className="space-y-1.5">
                        <label className="text-xs text-slate-500 uppercase tracking-wide">Email Address</label>
                        <input
                          type="email"
                          value={email}
                          disabled
                          className="w-full bg-[#050911] border border-white/10 rounded-lg px-4 py-2.5 text-slate-400 cursor-not-allowed"
                        />
                        <p className="text-xs text-slate-500">Contact support to change your email</p>
                      </div>
                    </motion.div>
                  )}

                  {activeTab === 'security' && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="space-y-6"
                    >
                      <h2 className="text-lg font-semibold text-white mb-4">Security Settings</h2>
                      
                      {/* Change Password */}
                      <div className="p-4 bg-white/5 rounded-lg">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="font-medium text-white">Password</h3>
                            <p className="text-xs text-slate-500">Last changed 30 days ago</p>
                          </div>
                          <button className="px-4 py-2 text-sm bg-cyan-500/20 text-cyan-400 rounded-lg hover:bg-cyan-500/30 transition-colors">
                            Change Password
                          </button>
                        </div>
                      </div>

                      {/* 2FA */}
                      <div className="p-4 bg-white/5 rounded-lg">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="font-medium text-white">Two-Factor Authentication</h3>
                            <p className="text-xs text-slate-500">Add an extra layer of security</p>
                          </div>
                          <button className="px-4 py-2 text-sm bg-green-500/20 text-green-400 rounded-lg hover:bg-green-500/30 transition-colors">
                            Enable
                          </button>
                        </div>
                      </div>

                      {/* Sessions */}
                      <div className="p-4 bg-white/5 rounded-lg">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="font-medium text-white">Active Sessions</h3>
                            <p className="text-xs text-slate-500">Manage your logged-in devices</p>
                          </div>
                          <button className="px-4 py-2 text-sm bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition-colors">
                            Sign Out All
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {activeTab === 'notifications' && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="space-y-6"
                    >
                      <h2 className="text-lg font-semibold text-white mb-4">Notification Preferences</h2>
                      
                      {Object.entries(notifications).map(([key, value]) => (
                        <div key={key} className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                          <div>
                            <h3 className="font-medium text-white capitalize">
                              {key.replace(/([A-Z])/g, ' $1').trim()}
                            </h3>
                            <p className="text-xs text-slate-500">
                              {key === 'priceAlerts' && 'Get notified when your price alerts trigger'}
                              {key === 'orderFills' && 'Get notified when orders are filled'}
                              {key === 'newsletter' && 'Receive our weekly market newsletter'}
                              {key === 'sound' && 'Play sounds for notifications'}
                            </p>
                          </div>
                          <button
                            onClick={() => setNotifications(prev => ({ ...prev, [key]: !prev[key as keyof typeof notifications] }))}
                            className={`w-12 h-6 rounded-full transition-colors ${
                              value ? 'bg-cyan-500' : 'bg-slate-600'
                            }`}
                          >
                            <div className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${
                              value ? 'translate-x-6' : 'translate-x-0.5'
                            }`} />
                          </button>
                        </div>
                      ))}
                    </motion.div>
                  )}

                  {activeTab === 'appearance' && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="space-y-6"
                    >
                      <h2 className="text-lg font-semibold text-white mb-4">Appearance</h2>
                      
                      {/* Theme */}
                      <div className="space-y-3">
                        <label className="text-xs text-slate-500 uppercase tracking-wide">Theme</label>
                        <div className="grid grid-cols-2 gap-3">
                          <button
                            onClick={() => setTheme('dark')}
                            className={`p-4 rounded-lg border transition-all ${
                              theme === 'dark'
                                ? 'bg-[#050911] border-cyan-500/50'
                                : 'bg-[#050911] border-white/10 hover:border-white/20'
                            }`}
                          >
                            <div className="w-full h-20 bg-[#0b1221] rounded-md mb-2 flex items-center justify-center">
                              <span className="text-2xl">🌙</span>
                            </div>
                            <span className="text-sm text-white">Dark</span>
                          </button>
                          <button
                            onClick={() => setTheme('light')}
                            className={`p-4 rounded-lg border transition-all opacity-50 cursor-not-allowed ${
                              theme === 'light'
                                ? 'bg-white border-cyan-500/50'
                                : 'bg-slate-200 border-white/10'
                            }`}
                          >
                            <div className="w-full h-20 bg-slate-100 rounded-md mb-2 flex items-center justify-center">
                              <span className="text-2xl">☀️</span>
                            </div>
                            <span className="text-sm text-slate-600">Light (Coming Soon)</span>
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* Save Button */}
                  <div className="mt-8 flex justify-end">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={handleSave}
                      className="px-6 py-2.5 bg-gradient-to-r from-cyan-500 to-cyan-400 text-[#050911] font-bold rounded-lg shadow-lg shadow-cyan-500/25"
                    >
                      Save Changes
                    </motion.button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
