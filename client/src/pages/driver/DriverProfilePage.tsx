import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { DriverHudApi } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import {
  Truck,
  Phone,
  Mail,
  TrendingUp,
  RotateCw,
  LogOut,
  LifeBuoy,
  ChevronRight,
  CreditCard,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Eye,
  EyeOff,
  Send,
  KeyRound,
} from 'lucide-react';
import { Button } from '../../components/common/Button';
import { ThemeToggle } from '../../components/common/ThemeToggle';

export const DriverProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const { logout, sendOtp } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Commercial License & Driver Credentials Form State
  const [licenseNumber, setLicenseNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [driverName, setDriverName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Password Management State
  const [passwordMode, setPasswordMode] = useState<'CURRENT_PASSWORD' | 'EMAIL_OTP'>('CURRENT_PASSWORD');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [otpSentMessage, setOtpSentMessage] = useState<string | null>(null);
  const [otpCountdown, setOtpCountdown] = useState(0);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  useEffect(() => {
    if (otpCountdown > 0) {
      const timer = setTimeout(() => setOtpCountdown(otpCountdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [otpCountdown]);

  const fetchProfile = async () => {
    setIsLoading(true);
    try {
      const res = await DriverHudApi.getProfile();
      setProfile(res.data);
      if (res.data?.driver) {
        setLicenseNumber(res.data.driver.licenseNumber || '');
        setPhone(res.data.driver.phone || '');
        setDriverName(res.data.driver.name || '');
      }
    } catch (err) {
      console.error('Failed to load driver profile:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleSaveCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(null);
    setSaveError(null);

    try {
      const res = await DriverHudApi.updateProfile({
        licenseNumber: licenseNumber.trim() || undefined,
        phone: phone.trim() || undefined,
        name: driverName.trim() || undefined,
      });

      if (res.data?.driver) {
        setProfile((prev: any) => ({
          ...prev,
          driver: {
            ...prev?.driver,
            ...res.data.driver,
          },
        }));
        setLicenseNumber(res.data.driver.licenseNumber || '');
        setPhone(res.data.driver.phone || '');
        setDriverName(res.data.driver.name || '');
      }
      setSaveSuccess('Commercial license and driver details updated successfully.');
    } catch (err: any) {
      setSaveError(
        err.response?.data?.error?.message ||
        err.response?.data?.message ||
        err.message ||
        'Failed to update profile.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleSendEmailOtp = async () => {
    const targetEmail = profile?.driver?.email;
    if (!targetEmail) {
      setPasswordError('No email associated with this driver profile.');
      return;
    }
    setIsSendingOtp(true);
    setPasswordError(null);
    setOtpSentMessage(null);
    try {
      await sendOtp({
        identifier: targetEmail,
        channel: 'EMAIL',
        purpose: 'LOGIN',
      });
      setOtpSentMessage(`Verification code sent to ${targetEmail}. Check your inbox.`);
      setOtpCountdown(60);
    } catch (err: any) {
      setPasswordError(
        err.response?.data?.error?.message ||
        err.response?.data?.message ||
        err.message ||
        'Failed to send verification code. Please try again.'
      );
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordSuccess(null);
    setPasswordError(null);

    if (!newPassword || newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation password do not match.');
      return;
    }

    const hasPassword = Boolean(profile?.driver?.hasPassword);

    if (hasPassword) {
      if (passwordMode === 'CURRENT_PASSWORD' && !currentPassword) {
        setPasswordError('Please enter your current password.');
        return;
      }
      if (passwordMode === 'EMAIL_OTP' && !otpCode.trim()) {
        setPasswordError('Please enter the 6-digit verification code sent to your email.');
        return;
      }
    }

    setIsUpdatingPassword(true);
    try {
      const res = await DriverHudApi.updatePassword({
        currentPassword: (hasPassword && passwordMode === 'CURRENT_PASSWORD') ? currentPassword : undefined,
        newPassword,
        otpCode: (hasPassword && passwordMode === 'EMAIL_OTP') ? otpCode.trim() : undefined,
        channel: 'EMAIL',
      });

      setPasswordSuccess(
        res.message ||
        (hasPassword ? 'Password updated successfully.' : 'Password set successfully. You can now log in using your email and password.')
      );
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setOtpCode('');
      setOtpSentMessage(null);
      setProfile((prev: any) => ({
        ...prev,
        driver: {
          ...prev?.driver,
          hasPassword: true,
        },
      }));
    } catch (err: any) {
      setPasswordError(
        err.response?.data?.error?.message ||
        err.response?.data?.message ||
        err.message ||
        'Failed to update password.'
      );
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex-1 min-h-0 flex items-center justify-center p-8 bg-surface">
        <RotateCw className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  const driver = profile?.driver || {};
  const perf = profile?.performance || {};

  return (
    <div className="flex-1 min-h-0 overflow-y-auto smooth-scroll overscroll-y-contain p-4 pb-24 space-y-4 select-none">
      {/* Profile Card Header */}
      <div className="p-6 rounded-xl bg-surface-lowest border border-outline-variant/60 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center font-bold text-lg text-primary shadow-sm">
              {driver.name ? driver.name.slice(0, 2).toUpperCase() : 'DR'}
            </div>
            <div>
              <h1 className="text-base font-semibold text-on-surface leading-tight">{driver.name || 'Driver'}</h1>
              <p className="text-xs text-on-surface-variant font-mono tabular-nums">
                LIC: {driver.licenseNumber ? (
                  <span className="text-on-surface font-medium">{driver.licenseNumber}</span>
                ) : (
                  <span className="text-amber-600 dark:text-amber-400">Not set</span>
                )}
              </p>
            </div>
          </div>

          <div>
            {driver.licenseNumber ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                <CheckCircle2 className="w-3 h-3" />
                Verified
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                <AlertTriangle className="w-3 h-3" />
                License Pending
              </span>
            )}
          </div>
        </div>

        <div className="pt-3 border-t border-outline-variant/60 dark:border-obsidian-750 grid grid-cols-2 gap-2 text-xs text-on-surface-variant">
          <div className="flex items-center gap-1.5">
            <Phone className="w-3.5 h-3.5 text-on-surface-variant" strokeWidth={1.5} />
            <span className="font-mono tabular-nums">{driver.phone || '—'}</span>
          </div>
          <div className="flex items-center gap-1.5 truncate">
            <Mail className="w-3.5 h-3.5 text-on-surface-variant" strokeWidth={1.5} />
            <span className="truncate">{driver.email || '—'}</span>
          </div>
        </div>
      </div>

      {/* Commercial License & Profile Update Section */}
      <div className="p-5 rounded-xl bg-surface-lowest border border-outline-variant/60 shadow-sm space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
            <CreditCard className="w-4 h-4" strokeWidth={1.5} />
          </div>
          <div>
            <h2 className="text-xs font-semibold text-on-surface">Commercial Driving Credentials</h2>
            <p className="text-[11px] text-on-surface-variant">Update your commercial driving license and contact information</p>
          </div>
        </div>

        {saveSuccess && (
          <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{saveSuccess}</span>
          </div>
        )}

        {saveError && (
          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{saveError}</span>
          </div>
        )}

        <form onSubmit={handleSaveCredentials} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-on-surface mb-1">
              Commercial Driving License (DL Number)
            </label>
            <div className="relative">
              <input
                type="text"
                value={licenseNumber}
                onChange={(e) => {
                  setLicenseNumber(e.target.value.toUpperCase());
                  setSaveSuccess(null);
                  setSaveError(null);
                }}
                placeholder="e.g. OD-02-2024-998877"
                className="w-full px-3 py-2 text-xs font-mono uppercase rounded-lg border border-outline-variant/60 bg-surface-lowest text-on-surface focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary placeholder:text-on-surface-variant/40"
              />
            </div>
            <p className="text-[10px] text-on-surface-variant mt-1">
              {driver.licenseNumber
                ? 'Your license is verified for route dispatches and commercial vehicle operations.'
                : 'Enter your driving license here anytime post-registration to become eligible for dispatches.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-medium text-on-surface mb-1">Full Name</label>
              <div className="relative">
                <input
                  type="text"
                  value={driverName}
                  onChange={(e) => {
                    setDriverName(e.target.value);
                    setSaveSuccess(null);
                    setSaveError(null);
                  }}
                  placeholder="Driver Name"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-outline-variant/60 bg-surface-lowest text-on-surface focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary placeholder:text-on-surface-variant/40"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-on-surface mb-1">Phone Number</label>
              <div className="relative">
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    setSaveSuccess(null);
                    setSaveError(null);
                  }}
                  placeholder="+919876543210"
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-outline-variant/60 bg-surface-lowest text-on-surface focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary placeholder:text-on-surface-variant/40"
                />
              </div>
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            disabled={isSaving}
            className="w-full h-9 text-xs font-semibold rounded-lg mt-1"
          >
            {isSaving ? (
              <>
                <RotateCw className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                Updating Credentials...
              </>
            ) : (
              'Save Driving Credentials'
            )}
          </Button>
        </form>
      </div>

      {/* Security & Password Settings Section */}
      <div className="p-5 rounded-xl bg-surface-lowest border border-outline-variant/60 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
              <KeyRound className="w-4 h-4" strokeWidth={1.5} />
            </div>
            <div>
              <h2 className="text-xs font-semibold text-on-surface">Security & Password</h2>
              <p className="text-[11px] text-on-surface-variant">
                {driver.hasPassword
                  ? 'Update your account password or reset via email code'
                  : 'Set a new password to sign in directly with email & password'}
              </p>
            </div>
          </div>

          <div>
            {driver.hasPassword ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                <CheckCircle2 className="w-3 h-3" />
                Password Set
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                <AlertTriangle className="w-3 h-3" />
                OTP Only
              </span>
            )}
          </div>
        </div>

        {/* Tab switch if driver already has a password */}
        {driver.hasPassword && (
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-surface-low rounded-lg border border-outline-variant/40">
            <button
              type="button"
              onClick={() => {
                setPasswordMode('CURRENT_PASSWORD');
                setPasswordError(null);
                setPasswordSuccess(null);
              }}
              className={`py-1.5 text-xs font-medium rounded-md transition-all ${
                passwordMode === 'CURRENT_PASSWORD'
                  ? 'bg-surface-lowest text-primary shadow-xs font-semibold'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Update Password
            </button>
            <button
              type="button"
              onClick={() => {
                setPasswordMode('EMAIL_OTP');
                setPasswordError(null);
                setPasswordSuccess(null);
              }}
              className={`py-1.5 text-xs font-medium rounded-md transition-all ${
                passwordMode === 'EMAIL_OTP'
                  ? 'bg-surface-lowest text-primary shadow-xs font-semibold'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Reset via Email Code
            </button>
          </div>
        )}

        {!driver.hasPassword && (
          <div className="p-3 rounded-lg bg-primary/5 border border-primary/20 text-xs text-on-surface space-y-1">
            <p className="font-semibold text-primary">Create Your Account Password</p>
            <p className="text-[11px] text-on-surface-variant">
              You logged in using Email OTP. Create a password below so you can sign in quickly using either your password or OTP.
            </p>
          </div>
        )}

        {passwordSuccess && (
          <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{passwordSuccess}</span>
          </div>
        )}

        {passwordError && (
          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{passwordError}</span>
          </div>
        )}

        {otpSentMessage && (
          <div className="p-3 rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-700 dark:text-sky-300 text-xs flex items-center gap-2">
            <Send className="w-4 h-4 shrink-0 text-sky-600" />
            <span>{otpSentMessage}</span>
          </div>
        )}

        <form onSubmit={handleUpdatePassword} className="space-y-3">
          {/* Current Password Field (when updating existing password) */}
          {driver.hasPassword && passwordMode === 'CURRENT_PASSWORD' && (
            <div>
              <label className="block text-xs font-medium text-on-surface mb-1">Current Password</label>
              <div className="relative">
                <input
                  type={showCurrentPassword ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => {
                    setCurrentPassword(e.target.value);
                    setPasswordError(null);
                    setPasswordSuccess(null);
                  }}
                  placeholder="Enter current password"
                  autoComplete="current-password"
                  className="w-full px-3 py-2 pr-10 text-xs rounded-lg border border-outline-variant/60 bg-surface-lowest text-on-surface focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary placeholder:text-on-surface-variant/40"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface p-1"
                >
                  {showCurrentPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          )}

          {/* Email OTP Field (when resetting via email OTP) */}
          {driver.hasPassword && passwordMode === 'EMAIL_OTP' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-on-surface-variant">Registered Email:</span>
                <span className="font-mono font-medium text-on-surface">{driver.email || '—'}</span>
              </div>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => {
                      setOtpCode(e.target.value.replace(/\D/g, ''));
                      setPasswordError(null);
                      setPasswordSuccess(null);
                    }}
                    placeholder="Enter 6-digit OTP"
                    className="w-full px-3 py-2 text-xs font-mono tracking-widest rounded-lg border border-outline-variant/60 bg-surface-lowest text-on-surface focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary placeholder:text-on-surface-variant/40 placeholder:tracking-normal"
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSendingOtp || otpCountdown > 0}
                  onClick={handleSendEmailOtp}
                  className="h-9 px-3 text-xs shrink-0 rounded-lg"
                >
                  {isSendingOtp ? (
                    <RotateCw className="w-3.5 h-3.5 animate-spin mr-1" />
                  ) : (
                    <Send className="w-3.5 h-3.5 mr-1" />
                  )}
                  {otpCountdown > 0 ? `Resend (${otpCountdown}s)` : 'Send Code'}
                </Button>
              </div>
            </div>
          )}

          {/* New Password & Confirm Password */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-medium text-on-surface mb-1">
                {driver.hasPassword ? 'New Password' : 'Password'}
              </label>
              <div className="relative">
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    setPasswordError(null);
                    setPasswordSuccess(null);
                  }}
                  placeholder="Min. 6 characters"
                  autoComplete="new-password"
                  className="w-full px-3 py-2 pr-10 text-xs rounded-lg border border-outline-variant/60 bg-surface-lowest text-on-surface focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary placeholder:text-on-surface-variant/40"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface p-1"
                >
                  {showNewPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-on-surface mb-1">Confirm Password</label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setPasswordError(null);
                    setPasswordSuccess(null);
                  }}
                  placeholder="Re-enter password"
                  autoComplete="new-password"
                  className="w-full px-3 py-2 pr-10 text-xs rounded-lg border border-outline-variant/60 bg-surface-lowest text-on-surface focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary placeholder:text-on-surface-variant/40"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface p-1"
                >
                  {showConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            disabled={isUpdatingPassword}
            className="w-full h-9 text-xs font-semibold rounded-lg mt-1"
          >
            {isUpdatingPassword ? (
              <>
                <RotateCw className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                Saving Password...
              </>
            ) : !driver.hasPassword ? (
              'Set New Password'
            ) : passwordMode === 'CURRENT_PASSWORD' ? (
              'Update Password'
            ) : (
              'Reset Password with Code'
            )}
          </Button>
        </form>
      </div>

      {/* Lifetime Performance Statistics */}
      <div className="p-4 rounded-xl bg-surface-lowest dark:bg-obsidian-900 border border-outline-variant/60 dark:border-obsidian-750 space-y-3.5">
        <h2 className="text-xs font-semibold text-on-surface flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" strokeWidth={1.5} />
          Performance summary
        </h2>

        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="p-3 rounded-lg bg-surface-low dark:bg-obsidian-850 border border-outline-variant/40 dark:border-obsidian-750">
            <span className="text-[11px] text-on-surface-variant block font-medium">Delivery completion rate</span>
            <span className="text-xl font-semibold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
              {perf.totalCompletedDeliveries + perf.totalFailedDeliveries > 0 && perf.onTimeDeliveryPercentage != null
                ? `${perf.onTimeDeliveryPercentage}%`
                : '—'}
            </span>
          </div>

          <div className="p-3 rounded-lg bg-surface-low dark:bg-obsidian-850 border border-outline-variant/40 dark:border-obsidian-750">
            <span className="text-[11px] text-on-surface-variant block font-medium">Delivered consignments</span>
            <span className="text-xl font-semibold font-mono tabular-nums text-on-surface">{perf.totalCompletedDeliveries ?? 0}</span>
          </div>

          <div className="p-3 rounded-lg bg-surface-low dark:bg-obsidian-850 border border-outline-variant/40 dark:border-obsidian-750">
            <span className="text-[11px] text-on-surface-variant block font-medium">Completed dispatches</span>
            <span className="text-xl font-semibold font-mono tabular-nums text-on-surface">{perf.completedRuns ?? 0}</span>
          </div>

          <div className="p-3 rounded-lg bg-surface-low dark:bg-obsidian-850 border border-outline-variant/40 dark:border-obsidian-750">
            <span className="text-[11px] text-on-surface-variant block font-medium">Pre-trip inspections</span>
            <span className="text-xl font-semibold font-mono tabular-nums text-on-surface">{perf.preTripInspectionsCompleted ?? 0}</span>
          </div>

          <div className="p-3 rounded-lg bg-surface-low dark:bg-obsidian-850 border border-outline-variant/40 dark:border-obsidian-750">
            <span className="text-[11px] text-on-surface-variant block font-medium">Kilometers saved</span>
            <span className="text-xl font-semibold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">{perf.kmSaved ?? 0} km</span>
          </div>

          <div className="p-3 rounded-lg bg-surface-low dark:bg-obsidian-850 border border-outline-variant/40 dark:border-obsidian-750">
            <span className="text-[11px] text-on-surface-variant block font-medium">Fuel / energy saved</span>
            <span className="text-lg font-semibold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 block">
              {perf.fuelSavedLitres ?? 0} L{perf.energySavedKwh ? ` + ${perf.energySavedKwh} kWh` : ''}
            </span>
            <span className="text-[11px] text-on-surface-variant font-mono tabular-nums">
              ₹{(perf.costSavedInr ?? 0).toLocaleString('en-IN')} saved
            </span>
          </div>

          <div className="p-3 rounded-lg bg-surface-low dark:bg-obsidian-850 border border-outline-variant/40 dark:border-obsidian-750">
            <span className="text-[11px] text-on-surface-variant block font-medium">Odometer driven</span>
            <span className="text-lg font-semibold font-mono tabular-nums text-on-surface">{perf.actualDistanceKm ?? 0} km</span>
          </div>

          <div className="p-3 rounded-lg bg-surface-low dark:bg-obsidian-850 border border-outline-variant/40 dark:border-obsidian-750">
            <span className="text-[11px] text-on-surface-variant block font-medium">Fuel / charge used</span>
            <span className="text-lg font-semibold font-mono tabular-nums text-on-surface">
              {(perf.actualFuelUsedLitres ?? 0) > 0
                ? `${perf.actualFuelUsedLitres} L`
                : `${perf.actualChargeUsedPct ?? 0}%`}
            </span>
          </div>
        </div>

        {Array.isArray(perf.recentShifts) && perf.recentShifts.length > 0 && (
          <div className="pt-3 border-t border-outline-variant/60 dark:border-obsidian-750 space-y-2">
            <span className="text-xs font-medium text-on-surface-variant block">
              Recent shift odometer & usage logs
            </span>
            <div className="space-y-1.5">
              {perf.recentShifts.map((s: any) => (
                <div
                  key={s.id}
                  className="p-2.5 rounded-md bg-surface-low dark:bg-obsidian-850 border border-outline-variant/40 dark:border-obsidian-750 flex items-center justify-between text-xs font-mono tabular-nums"
                >
                  <div>
                    <span className="text-on-surface font-medium block">
                      {s.startOdometerKm ?? '—'} → {s.endOdometerKm ?? '—'} km
                    </span>
                    <span className="text-[11px] text-on-surface-variant">
                      {s.startTime} - {s.endTime}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold block">{s.actualDistanceKm ?? 0} km driven</span>
                    <span className="text-[11px] text-on-surface-variant">
                      Used {s.actualFuelOrChargeUsed ?? 0} {s.fuelUnit || 'L'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Quick Access Menu */}
      <div className="rounded-xl bg-surface-lowest border border-outline-variant/60 shadow-sm overflow-hidden divide-y divide-outline-variant/60 text-xs">
        <button
          onClick={() => navigate('/driver/support')}
          aria-label="Navigate to Field Support and Incident Reporting"
          className="w-full p-4 flex items-center justify-between text-on-surface hover:bg-surface transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <LifeBuoy className="w-4 h-4 text-red-500" />
            <span className="font-semibold">Field Support & Incident Reporting</span>
          </div>
          <ChevronRight className="w-4 h-4 text-on-surface-variant" />
        </button>

        <button
          onClick={() => navigate('/driver/vehicle-check')}
          aria-label="Navigate to Pre-Trip Vehicle Safety Checklist"
          className="w-full p-4 flex items-center justify-between text-on-surface hover:bg-surface transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <Truck className="w-4 h-4 text-primary" />
            <span className="font-semibold">Vehicle Safety Checklist</span>
          </div>
          <ChevronRight className="w-4 h-4 text-on-surface-variant" />
        </button>

        <div className="p-4 flex items-center justify-between gap-3 text-on-surface">
          <div className="min-w-0">
            <span className="font-semibold block">Dark Mode</span>
            <span className="text-[11px] text-on-surface-variant block">
              White daylight mode by default
            </span>
          </div>
          <ThemeToggle variant="switch" />
        </div>
      </div>

      {/* Logout */}
      <Button
        variant="outline"
        onClick={logout}
        className="w-full h-11 border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 font-bold rounded-lg"
      >
        <LogOut className="w-4 h-4 mr-1.5" />
        Log Out of Driver Cockpit
      </Button>
    </div>
  );
};
