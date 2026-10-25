import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import api from '../api/axios';
import toast from 'react-hot-toast';
import {
  HiOutlineUser,
  HiOutlineCurrencyDollar,
  HiOutlineLockClosed,
  HiOutlineDownload,
  HiOutlineShieldCheck,
  HiOutlineCheck,
  HiOutlineEye,
  HiOutlineEyeOff,
  HiOutlineExclamationCircle,
  HiOutlineCalendar,
  HiOutlineSparkles,
  HiOutlineRefresh,
  HiOutlineTrash,
} from 'react-icons/hi';

export default function SettingsPage() {
  const { user, refreshProfile, updateProfile } = useAuth();
  const {
    currency,
    setCurrency,
    dateFormat,
    setDateFormat,
    formatCurrency,
    formatDate,
    SUPPORTED_CURRENCIES,
    SUPPORTED_DATE_FORMATS,
  } = usePreferences();

  const [activeTab, setActiveTab] = useState('profile'); // 'profile' | 'preferences' | 'security' | 'data'

  // Profile Form state
  const [name, setName] = useState(user?.name || '');
  const [profileSaving, setProfileSaving] = useState(false);

  // Preference Form state (local before save)
  const [selectedCurrency, setSelectedCurrency] = useState(currency);
  const [selectedDateFormat, setSelectedDateFormat] = useState(dateFormat);
  const [prefsSaving, setPrefsSaving] = useState(false);

  // Password Form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);

  // Export / Data state
  const [exportingCsv, setExportingCsv] = useState(false);
  const [exportingJson, setExportingJson] = useState(false);

  // Destructive confirmation modal state
  const [dangerModalOpen, setDangerModalOpen] = useState(false);
  const [dangerAction, setDangerAction] = useState(null); // 'clear_transactions' | 'reset_categories'
  const [confirmInput, setConfirmInput] = useState('');
  const [dangerProcessing, setDangerProcessing] = useState(false);

  // Blockchain node status state
  const [nodeStatus, setNodeStatus] = useState({
    status: 'loading',
    chainId: null,
    networkName: '',
    contractDeployed: false,
    maskedAddress: '',
  });

  // Sync state if user changes
  useEffect(() => {
    if (user?.name) {
      setName(user.name);
    }
  }, [user?.name]);

  useEffect(() => {
    setSelectedCurrency(currency);
  }, [currency]);

  useEffect(() => {
    setSelectedDateFormat(dateFormat);
  }, [dateFormat]);

  useEffect(() => {
    let mounted = true;
    api
      .get('/integrity/status')
      .then((res) => {
        if (mounted && res.data?.data) {
          setNodeStatus(res.data.data);
        }
      })
      .catch(() => {
        if (mounted) {
          setNodeStatus({
            status: 'offline',
            chainId: null,
            networkName: '',
            contractDeployed: false,
            maskedAddress: '',
          });
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  // Handle Profile Update
  async function handleProfileSubmit(e) {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Name cannot be empty.');
      return;
    }
    setProfileSaving(true);
    try {
      const res = await updateProfile({ name: name.trim() });
      if (res?.success) {
        toast.success('Profile name updated successfully!');
      } else {
        toast.error(res?.message || 'Failed to update profile.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setProfileSaving(false);
    }
  }

  // Handle Preferences Save
  function handlePreferencesSubmit(e) {
    e.preventDefault();
    setPrefsSaving(true);
    try {
      setCurrency(selectedCurrency);
      setDateFormat(selectedDateFormat);
      toast.success('Display preferences saved and applied!');
    } catch (err) {
      toast.error('Failed to save preferences.');
    } finally {
      setPrefsSaving(false);
    }
  }

  // Handle Password Change
  async function handlePasswordSubmit(e) {
    e.preventDefault();
    if (!currentPassword) {
      toast.error('Please enter your current password.');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }
    if (newPassword === currentPassword) {
      toast.error('New password cannot be the same as current password.');
      return;
    }

    setPasswordSaving(true);
    try {
      const res = await api.put('/auth/change-password', {
        currentPassword,
        newPassword,
      });
      if (res.data?.success) {
        toast.success('Password changed successfully! Keep it safe.');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        toast.error(res.data?.message || 'Failed to change password.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password.');
    } finally {
      setPasswordSaving(false);
    }
  }

  // Handle CSV Export
  async function handleExportCsv() {
    setExportingCsv(true);
    try {
      const res = await api.get('/transactions/export/csv', {
        responseType: 'blob',
      });
      const blob = new Blob([res.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `budgettracker_transactions_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('Transactions CSV exported successfully!');
    } catch (err) {
      toast.error('Failed to export transactions CSV.');
    } finally {
      setExportingCsv(false);
    }
  }

  // Handle Full JSON Backup Export
  async function handleExportJson() {
    setExportingJson(true);
    try {
      const res = await api.get('/auth/export-all');
      const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(res.data, null, 2));
      const a = document.createElement('a');
      a.href = dataStr;
      a.download = `budgettracker_account_backup_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      toast.success('Complete account backup JSON exported!');
    } catch (err) {
      toast.error('Failed to export account backup.');
    } finally {
      setExportingJson(false);
    }
  }

  // Destructive actions handling
  function openDangerModal(action) {
    setDangerAction(action);
    setConfirmInput('');
    setDangerModalOpen(true);
  }

  async function executeDangerAction() {
    if (confirmInput !== 'CONFIRM DELETE') {
      toast.error('Please type "CONFIRM DELETE" exactly to proceed.');
      return;
    }

    setDangerProcessing(true);
    try {
      if (dangerAction === 'clear_transactions') {
        const res = await api.delete('/transactions/all');
        const count = res.data?.count ?? 0;
        toast.success(`Removed ${count} transactions safely.`);
      }
      setDangerModalOpen(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Destructive action failed.');
    } finally {
      setDangerProcessing(false);
    }
  }

  const tabs = [
    { id: 'profile', label: 'Profile Information', icon: HiOutlineUser },
    { id: 'preferences', label: 'Display & Currency', icon: HiOutlineCurrencyDollar },
    { id: 'security', label: 'Security & Password', icon: HiOutlineLockClosed },
    { id: 'data', label: 'Data & Export', icon: HiOutlineDownload },
  ];

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Top Banner / Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-[#2A2038]">
        <div>
          <h1 className="text-2xl font-extrabold text-[#F8FAFC] tracking-tight">User Settings & Preferences</h1>
          <p className="text-sm text-[#A1A1AA] mt-1">
            Customize display currency, date format, profile details, and account security.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#2A1747] text-[#A855F7] border border-[#8B5CF6]/30">
            <span className="w-2 h-2 rounded-full bg-[#34D399]" />
            Session Active
          </span>
        </div>
      </div>

      {/* Settings Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-[#2A2038] no-scrollbar">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`
                flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-200
                ${
                  isActive
                    ? 'bg-[#2A1747] text-[#F8FAFC] border border-[#8B5CF6]/40 shadow-glow-purple'
                    : 'text-[#A1A1AA] hover:text-[#F8FAFC] hover:bg-[#1A1224] border border-transparent'
                }
              `}
            >
              <Icon size={16} className={isActive ? 'text-[#A855F7]' : 'text-[#71717A]'} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Profile Information */}
      {activeTab === 'profile' && (
        <div className="space-y-6 animate-fadeIn">
          <div className="bg-[#14101F] rounded-3xl border border-[#2A2038] p-6 sm:p-7 shadow-card">
            <div className="flex items-center gap-4 pb-6 border-b border-[#2A2038]">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#8B5CF6] to-[#DB2777] flex items-center justify-center text-white text-2xl font-extrabold shadow-md flex-shrink-0">
                {user?.name?.charAt(0).toUpperCase() || 'U'}
              </div>
              <div className="min-w-0">
                <h3 className="text-lg font-bold text-[#F8FAFC] truncate">{user?.name || 'User Profile'}</h3>
                <p className="text-xs text-[#A1A1AA] truncate font-mono">{user?.email}</p>
                <div className="mt-2 flex items-center gap-2 flex-wrap">
                  {user?.is_email_verified === true ? (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#34D399]/15 text-[#34D399] border border-[#34D399]/30 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#34D399]" />
                      Verified Account
                    </span>
                  ) : user?.is_email_verified === false ? (
                    <a
                      href="/verify-email"
                      className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#F59E0B]/15 text-[#F59E0B] border border-[#F59E0B]/30 hover:bg-[#F59E0B]/25 transition-all flex items-center gap-1.5"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[#F59E0B] animate-pulse" />
                      Unverified (Click to Verify)
                    </a>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#71717A]/15 text-[#A1A1AA] border border-[#71717A]/30 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#71717A]" />
                      Verification Unknown
                    </span>
                  )}
                  <span className="text-[11px] text-[#71717A]">
                    Member since {formatDate(user?.created_at || '2026-01-01')}
                  </span>
                </div>
              </div>
            </div>

            <form onSubmit={handleProfileSubmit} className="mt-6 space-y-5">
              <div>
                <label className="block text-xs font-semibold text-[#A1A1AA] uppercase tracking-wider mb-2">
                  Full Name (Permitted Field)
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={100}
                  required
                  placeholder="Your full name"
                  className="w-full px-4 py-3 bg-[#0D0915] border border-[#2A2038] focus:border-[#8B5CF6] focus:ring-1 focus:ring-[#8B5CF6] rounded-xl text-sm text-[#F8FAFC] outline-none transition"
                />
                <p className="text-[11px] text-[#71717A] mt-1.5">
                  This name is displayed on your personal dashboard, notifications, and export reports.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#71717A] uppercase tracking-wider mb-2">
                  Email Address (Primary Login ID)
                </label>
                <input
                  type="email"
                  value={user?.email || ''}
                  disabled
                  className="w-full px-4 py-3 bg-[#0D0915]/50 border border-[#2A2038]/50 rounded-xl text-sm text-[#71717A] cursor-not-allowed font-mono"
                />
                <p className="text-[11px] text-[#71717A] mt-1.5">
                  Email address is locked to maintain cryptographic integrity records and audit continuity.
                </p>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={profileSaving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] hover:from-[#7C3AED] hover:to-[#6D28D9] text-white rounded-xl text-xs font-bold shadow-glow-purple transition active:scale-95 disabled:opacity-50"
                >
                  {profileSaving ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Saving Changes...</span>
                    </>
                  ) : (
                    <>
                      <HiOutlineCheck size={16} />
                      <span>Save Profile Changes</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Tab 2: Display & Regional Preferences */}
      {activeTab === 'preferences' && (
        <div className="space-y-6 animate-fadeIn">
          <form onSubmit={handlePreferencesSubmit} className="space-y-6">
            <div className="bg-[#14101F] rounded-3xl border border-[#2A2038] p-6 sm:p-7 shadow-card space-y-6">
              <div>
                <h3 className="text-base font-bold text-[#F8FAFC]">Display Currency</h3>
                <p className="text-xs text-[#A1A1AA] mt-0.5">
                  Choose the currency used for all monetary balances, transaction ledgers, budget caps, and analytics charts.
                </p>
              </div>

              {/* Currency Selector Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {Object.values(SUPPORTED_CURRENCIES).map((curr) => {
                  const isSelected = selectedCurrency === curr.code;
                  return (
                    <div
                      key={curr.code}
                      onClick={() => setSelectedCurrency(curr.code)}
                      className={`
                        p-3.5 rounded-2xl border cursor-pointer transition-all duration-200 flex items-center justify-between
                        ${
                          isSelected
                            ? 'bg-[#2A1747] border-[#8B5CF6] shadow-glow-purple text-[#F8FAFC]'
                            : 'bg-[#0D0915] border-[#2A2038] hover:border-[#8B5CF6]/40 text-[#A1A1AA]'
                        }
                      `}
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-xl bg-[#14101F] border border-[#2A2038] flex items-center justify-center font-bold text-sm text-[#A855F7]">
                          {curr.symbol}
                        </span>
                        <div>
                          <p className="text-xs font-bold text-[#F8FAFC]">{curr.code}</p>
                          <p className="text-[10px] text-[#71717A] truncate">{curr.name}</p>
                        </div>
                      </div>
                      {isSelected && <HiOutlineCheck className="text-[#34D399]" size={18} />}
                    </div>
                  );
                })}
              </div>

              {/* Currency Live Preview */}
              <div className="p-4 rounded-2xl bg-[#0D0915] border border-[#2A2038] space-y-2">
                <span className="text-[10px] font-bold text-[#A855F7] uppercase tracking-wider">
                  Live Currency Preview
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  <div className="p-2.5 rounded-xl bg-[#14101F] border border-[#2A2038]">
                    <span className="text-[10px] text-[#71717A]">Net Balance</span>
                    <p className="text-sm font-bold text-[#34D399]">
                      {formatCurrency(32200, selectedCurrency)}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#14101F] border border-[#2A2038]">
                    <span className="text-[10px] text-[#71717A]">Monthly Spending Cap</span>
                    <p className="text-sm font-bold text-[#A855F7]">
                      {formatCurrency(50000, selectedCurrency)}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#14101F] border border-[#2A2038]">
                    <span className="text-[10px] text-[#71717A]">Sample Transaction</span>
                    <p className="text-sm font-bold text-[#FB7185]">
                      -{formatCurrency(3200, selectedCurrency)}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Date Format Section */}
            <div className="bg-[#14101F] rounded-3xl border border-[#2A2038] p-6 sm:p-7 shadow-card space-y-6">
              <div>
                <h3 className="text-base font-bold text-[#F8FAFC]">Date Format</h3>
                <p className="text-xs text-[#A1A1AA] mt-0.5">
                  Select your preferred date display notation throughout transaction rows, goal target dates, and report periods.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {SUPPORTED_DATE_FORMATS.map((fmt) => {
                  const isSelected = selectedDateFormat === fmt.id;
                  return (
                    <div
                      key={fmt.id}
                      onClick={() => setSelectedDateFormat(fmt.id)}
                      className={`
                        p-3.5 rounded-2xl border cursor-pointer transition-all duration-200 flex items-center justify-between
                        ${
                          isSelected
                            ? 'bg-[#2A1747] border-[#8B5CF6] shadow-glow-purple text-[#F8FAFC]'
                            : 'bg-[#0D0915] border-[#2A2038] hover:border-[#8B5CF6]/40 text-[#A1A1AA]'
                        }
                      `}
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl bg-[#14101F] text-[#A855F7] border border-[#2A2038]">
                          <HiOutlineCalendar size={18} />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-[#F8FAFC]">{fmt.label}</p>
                          <p className="text-[11px] text-[#A1A1AA] font-mono mt-0.5">
                            Today: {formatDate(new Date().toISOString(), fmt.id)}
                          </p>
                        </div>
                      </div>
                      {isSelected && <HiOutlineCheck className="text-[#34D399]" size={18} />}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={prefsSaving}
                className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] hover:from-[#7C3AED] hover:to-[#6D28D9] text-white rounded-xl text-xs font-bold shadow-glow-purple transition active:scale-95 disabled:opacity-50"
              >
                <HiOutlineCheck size={16} />
                <span>Save & Apply Preferences</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tab 3: Security & Credentials */}
      {activeTab === 'security' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Password Change Card */}
          <div className="bg-[#14101F] rounded-3xl border border-[#2A2038] p-6 sm:p-7 shadow-card">
            <div className="flex items-center gap-3 pb-4 border-b border-[#2A2038]">
              <div className="p-2.5 rounded-xl bg-[#2A1747] text-[#A855F7] border border-[#8B5CF6]/30">
                <HiOutlineLockClosed size={22} />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#F8FAFC]">Change Password</h3>
                <p className="text-xs text-[#A1A1AA]">
                  Protected with salted bcrypt hashing (10 rounds). Never stored in plaintext.
                </p>
              </div>
            </div>

            <form onSubmit={handlePasswordSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#A1A1AA] uppercase tracking-wider mb-2">
                  Current Password
                </label>
                <div className="relative">
                  <input
                    type={showCurrentPw ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                    placeholder="Enter existing password"
                    className="w-full px-4 py-3 bg-[#0D0915] border border-[#2A2038] focus:border-[#8B5CF6] focus:ring-1 focus:ring-[#8B5CF6] rounded-xl text-sm text-[#F8FAFC] outline-none transition pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPw(!showCurrentPw)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#71717A] hover:text-[#A1A1AA] transition"
                  >
                    {showCurrentPw ? <HiOutlineEyeOff size={18} /> : <HiOutlineEye size={18} />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#A1A1AA] uppercase tracking-wider mb-2">
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPw ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      minLength={6}
                      maxLength={100}
                      placeholder="Minimum 6 characters"
                      className="w-full px-4 py-3 bg-[#0D0915] border border-[#2A2038] focus:border-[#8B5CF6] focus:ring-1 focus:ring-[#8B5CF6] rounded-xl text-sm text-[#F8FAFC] outline-none transition pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPw(!showNewPw)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#71717A] hover:text-[#A1A1AA] transition"
                    >
                      {showNewPw ? <HiOutlineEyeOff size={18} /> : <HiOutlineEye size={18} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#A1A1AA] uppercase tracking-wider mb-2">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPw ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      minLength={6}
                      maxLength={100}
                      placeholder="Repeat new password"
                      className="w-full px-4 py-3 bg-[#0D0915] border border-[#2A2038] focus:border-[#8B5CF6] focus:ring-1 focus:ring-[#8B5CF6] rounded-xl text-sm text-[#F8FAFC] outline-none transition pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPw(!showConfirmPw)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#71717A] hover:text-[#A1A1AA] transition"
                    >
                      {showConfirmPw ? <HiOutlineEyeOff size={18} /> : <HiOutlineEye size={18} />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="pt-3 flex justify-end">
                <button
                  type="submit"
                  disabled={passwordSaving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] hover:from-[#7C3AED] hover:to-[#6D28D9] text-white rounded-xl text-xs font-bold shadow-glow-purple transition active:scale-95 disabled:opacity-50"
                >
                  {passwordSaving ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Updating Password...</span>
                    </>
                  ) : (
                    <>
                      <HiOutlineShieldCheck size={16} />
                      <span>Update Password</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Blockchain Node Status Card */}
          <div className="bg-[#14101F] rounded-3xl border border-[#2A2038] p-6 sm:p-7 shadow-card">
            <div className="flex items-center justify-between pb-4 border-b border-[#2A2038]">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-[#34D399]/15 text-[#34D399] border border-[#34D399]/30">
                  <HiOutlineShieldCheck size={22} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#F8FAFC]">Blockchain Integrity Architecture</h3>
                  <p className="text-xs text-[#A1A1AA]">
                    Local EVM Smart Contract: <span className="font-mono text-[#F8FAFC]">TransactionIntegrity.sol</span>
                  </p>
                </div>
              </div>
              {nodeStatus.status === 'loading' ? (
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#8B5CF6]/15 text-[#A855F7] border border-[#8B5CF6]/30 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#A855F7] animate-ping" />
                  Checking Node...
                </span>
              ) : nodeStatus.status === 'online' ? (
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#34D399]/15 text-[#34D399] border border-[#34D399]/30 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#34D399] animate-pulse" />
                  Node Online
                </span>
              ) : nodeStatus.status === 'unconfigured' ? (
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#F59E0B]/15 text-[#F59E0B] border border-[#F59E0B]/30 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#F59E0B]" />
                  Node Unconfigured
                </span>
              ) : (
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#EF4444]/15 text-[#EF4444] border border-[#EF4444]/30 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#EF4444]" />
                  Node Offline
                </span>
              )}
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 bg-[#0D0915] rounded-xl border border-[#2A2038]">
                <span className="text-[#71717A] text-[10px] uppercase font-semibold">RPC Connection</span>
                <p className="font-mono text-[#F8FAFC] font-semibold mt-0.5 truncate">
                  {nodeStatus.status === 'online'
                    ? 'Connected (Backend RPC)'
                    : nodeStatus.status === 'loading'
                    ? 'Connecting...'
                    : 'Disconnected'}
                </p>
              </div>
              <div className="p-3 bg-[#0D0915] rounded-xl border border-[#2A2038]">
                <span className="text-[#71717A] text-[10px] uppercase font-semibold">Network / Chain ID</span>
                <p className="font-mono text-[#F8FAFC] font-semibold mt-0.5">
                  {nodeStatus.chainId
                    ? `${nodeStatus.chainId} (${nodeStatus.networkName || 'Local'})`
                    : 'Unavailable'}
                </p>
              </div>
              <div className="p-3 bg-[#0D0915] rounded-xl border border-[#2A2038]">
                <span className="text-[#71717A] text-[10px] uppercase font-semibold">Contract Deployment</span>
                <p className="font-mono text-[#A855F7] font-semibold mt-0.5 truncate">
                  {nodeStatus.contractDeployed
                    ? nodeStatus.maskedAddress || 'Deployed on-chain'
                    : 'Not Found on-chain'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Data & Export */}
      {activeTab === 'data' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Safe Data Export Card */}
          <div className="bg-[#14101F] rounded-3xl border border-[#2A2038] p-6 sm:p-7 shadow-card space-y-6">
            <div>
              <h3 className="text-base font-bold text-[#F8FAFC]">Data Export & Portability</h3>
              <p className="text-xs text-[#A1A1AA] mt-0.5">
                Download your complete financial records at any time. Exports are generated securely on the server with user-isolated ownership checks.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-5 bg-[#0D0915] rounded-2xl border border-[#2A2038] flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2.5 text-[#34D399] font-bold text-sm">
                    <HiOutlineDownload size={18} />
                    <span>Transactions Spreadsheet (.CSV)</span>
                  </div>
                  <p className="text-xs text-[#A1A1AA] mt-2 leading-relaxed">
                    Export all your income and expense transactions formatted for Microsoft Excel, Google Sheets, or accounting software.
                  </p>
                </div>
                <div className="pt-4">
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    disabled={exportingCsv}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#1B1429] hover:bg-[#2A1747] text-[#E9D5FF] border border-[#8B5CF6]/30 rounded-xl text-xs font-bold transition active:scale-95 disabled:opacity-50"
                  >
                    {exportingCsv ? 'Generating CSV...' : 'Download Transactions CSV'}
                  </button>
                </div>
              </div>

              <div className="p-5 bg-[#0D0915] rounded-2xl border border-[#2A2038] flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2.5 text-[#A855F7] font-bold text-sm">
                    <HiOutlineSparkles size={18} />
                    <span>Complete Account Backup (.JSON)</span>
                  </div>
                  <p className="text-xs text-[#A1A1AA] mt-2 leading-relaxed">
                    Full account snapshot including custom categories, budgets, milestones, goals, and transaction ledger.
                  </p>
                </div>
                <div className="pt-4">
                  <button
                    type="button"
                    onClick={handleExportJson}
                    disabled={exportingJson}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#8B5CF6] to-[#DB2777] text-white rounded-xl text-xs font-bold shadow-glow-purple transition active:scale-95 disabled:opacity-50"
                  >
                    {exportingJson ? 'Generating Backup...' : 'Download Full JSON Backup'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Danger Zone Card */}
          <div className="bg-[#14101F] rounded-3xl border border-[#FB7185]/30 p-6 sm:p-7 shadow-card">
            <div className="flex items-center gap-3 pb-4 border-b border-[#2A2038]">
              <div className="p-2.5 rounded-xl bg-[#FB7185]/15 text-[#FB7185] border border-[#FB7185]/30">
                <HiOutlineExclamationCircle size={22} />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#FB7185]">Destructive Action Safeguards</h3>
                <p className="text-xs text-[#A1A1AA]">
                  Operations here are irreversible. All actions require typed confirmation before execution.
                </p>
              </div>
            </div>

            <div className="mt-5 p-4 rounded-2xl bg-[#0D0915] border border-[#FB7185]/20 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-[#F8FAFC]">Clear Transaction History</p>
                <p className="text-[11px] text-[#A1A1AA] mt-0.5">
                  Permanently delete all transaction entries for this user. Categories, budgets, and goals remain intact.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openDangerModal('clear_transactions')}
                className="px-4 py-2 rounded-xl bg-[#FB7185]/15 hover:bg-[#FB7185]/25 text-[#FB7185] border border-[#FB7185]/30 text-xs font-bold transition flex-shrink-0"
              >
                Clear Transactions
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Destructive Actions */}
      {dangerModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#14101F] rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#FB7185]/40 animate-modal">
            <div className="flex items-center gap-3 pb-3 border-b border-[#2A2038]">
              <div className="p-2 rounded-xl bg-[#FB7185]/15 text-[#FB7185]">
                <HiOutlineTrash size={22} />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#FB7185]">Confirm Irreversible Action</h3>
                <p className="text-xs text-[#A1A1AA]">Please verify your intent</p>
              </div>
            </div>

            <div className="py-4 space-y-3 text-xs text-[#A1A1AA]">
              <p className="leading-relaxed">
                This action will delete all recorded transactions for your account. This action cannot be undone.
              </p>
              <div className="p-3 bg-[#0D0915] rounded-xl border border-[#2A2038]">
                <p className="text-[11px] text-[#71717A]">To confirm, type <span className="font-mono text-[#FB7185] font-bold">CONFIRM DELETE</span> below:</p>
                <input
                  type="text"
                  value={confirmInput}
                  onChange={(e) => setConfirmInput(e.target.value)}
                  placeholder="CONFIRM DELETE"
                  className="mt-2 w-full px-3 py-2 bg-[#14101F] border border-[#2A2038] focus:border-[#FB7185] rounded-lg text-xs text-[#F8FAFC] font-mono outline-none"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-[#2A2038] flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDangerModalOpen(false)}
                className="px-4 py-2 bg-[#1B1429] hover:bg-[#2A2038] text-[#A1A1AA] hover:text-[#F8FAFC] rounded-xl text-xs font-semibold transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmInput !== 'CONFIRM DELETE' || dangerProcessing}
                onClick={executeDangerAction}
                className="px-4 py-2 bg-[#FB7185] hover:bg-[#F43F5E] text-white rounded-xl text-xs font-bold transition disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {dangerProcessing ? 'Deleting...' : 'Permanently Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
