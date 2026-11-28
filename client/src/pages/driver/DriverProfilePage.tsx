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
  User as UserIcon,
} from 'lucide-react';
import { Button } from '../../components/common/Button';
import { ThemeToggle } from '../../components/common/ThemeToggle';

export const DriverProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Commercial License & Driver Credentials Form State
  const [licenseNumber, setLicenseNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [driverName, setDriverName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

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
