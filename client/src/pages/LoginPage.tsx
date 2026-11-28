import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, OtpChannel, OtpProvidersStatus, DemoShowcaseRole } from '../context/AuthContext';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { GoogleSignInButton } from '../components/auth/GoogleSignInButton';
import { User } from '../types';
import {
  Route,
  Lock,
  Mail,
  AlertCircle,
  User as UserIcon,
  CheckCircle2,
  Phone,
  CreditCard,
  KeyRound,
  ArrowLeft,
  RefreshCw,
  Shield,
  Truck,
  Loader2,
} from 'lucide-react';
import { ThemeToggle } from '../components/common/ThemeToggle';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    login,
    demoLogin,
    getOtpProviders,
    sendOtp,
    verifyOtp,
    loginWithOtp,
    register,
    googleLogin,
    isLoading,
  } = useAuth();

  // Top-level Auth Mode: Sign In vs Create Account
  const [authMode, setAuthMode] = useState<'SIGN_IN' | 'REGISTER'>('SIGN_IN');

  // Sign-In Method: Passwordless OTP (Primary) vs Password (Admins / Managers)
  const [signInMethod, setSignInMethod] = useState<'OTP' | 'PASSWORD'>('OTP');

  // Passwordless OTP Sign-In State
  const [otpLoginIdentifier, setOtpLoginIdentifier] = useState('');
  const [otpLoginStep, setOtpLoginStep] = useState<'IDENTIFY' | 'VERIFY'>('IDENTIFY');
  const [otpLoginTarget, setOtpLoginTarget] = useState('');
  const [otpLoginChannel, setOtpLoginChannel] = useState<OtpChannel>('EMAIL');
  const [otpLoginCode, setOtpLoginCode] = useState('');

  // Corporate Password Sign-In State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Driver OTP-Verified Registration State
  const [regStep, setRegStep] = useState<'DETAILS' | 'VERIFY_OTP'>('DETAILS');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regLicense, setRegLicense] = useState('');
  const [regOtpChannel, setRegOtpChannel] = useState<OtpChannel>('EMAIL');
  const [regOtpTarget, setRegOtpTarget] = useState('');
  const [regOtpCode, setRegOtpCode] = useState('');

  // Shared UI Feedback, Provider Readiness & Timer State
  const [otpProviders, setOtpProviders] = useState<OtpProvidersStatus | null>(null);
  const [otpBusy, setOtpBusy] = useState(false);
  const [demoBusyRole, setDemoBusyRole] = useState<DemoShowcaseRole | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getOtpProviders()
      .then((status) => {
        if (!active) return;
        setOtpProviders(status);
        if (!status.emailConfigured && status.smsConfigured) {
          setRegOtpChannel('PHONE');
        } else if (!status.smsConfigured && status.emailConfigured) {
          setRegOtpChannel('EMAIL');
        }
      })
      .catch(() => {
        // Ignore provider probe error; backend returns descriptive 503 if unconfigured
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const redirectByRole = (user: User) => {
    if (user.role === 'DRIVER') {
      navigate('/driver');
    } else {
      navigate('/admin/control-center');
    }
  };

  const resetFeedback = () => {
    setError(null);
    setSuccessMessage(null);
  };

  const handleModeSwitch = (mode: 'SIGN_IN' | 'REGISTER') => {
    setAuthMode(mode);
    resetFeedback();
    setOtpLoginStep('IDENTIFY');
    setOtpLoginCode('');
    setRegStep('DETAILS');
    setRegOtpCode('');
  };

  const handleGoogleCredential = async (credential: string) => {
    resetFeedback();
    try {
      const user = await googleLogin(credential, authMode);
      redirectByRole(user);
    } catch (err: any) {
      const errorCode = err.response?.data?.error?.code;
      const errorMessage =
        err.response?.data?.error?.message ||
        err.response?.data?.message ||
        err.message ||
        'Google Sign-In failed.';

      if (errorCode === 'ACCOUNT_NOT_FOUND') {
        const googleProfile = err.response?.data?.error?.details?.[0];
        handleModeSwitch('REGISTER');
        if (googleProfile?.email) setRegEmail(googleProfile.email);
        if (googleProfile?.name) setRegName(googleProfile.name);
        setError(errorMessage);
        return;
      }

      setError(errorMessage);
    }
  };

  const handleSendLoginOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    resetFeedback();

    if (!otpLoginIdentifier.trim()) {
      setError('Enter your registered email address or phone number.');
      return;
    }

    setOtpBusy(true);
    try {
      const result = await sendOtp({
        identifier: otpLoginIdentifier.trim(),
        purpose: 'LOGIN',
      });
      setOtpLoginTarget(result.target);
      setOtpLoginChannel(result.channel);
      setOtpLoginStep('VERIFY');
      setResendCooldown(30);
      setSuccessMessage(
        result.channel === 'EMAIL'
          ? `6-digit verification code emailed to ${result.target}. Check your inbox or spam folder.`
          : `6-digit verification code sent via SMS to ${result.target}.`
      );
    } catch (err: any) {
      setError(
        err.friendlyMessage ||
          err.response?.data?.error?.message ||
          err.response?.data?.message ||
          err.message ||
          'Unable to send verification code.'
      );
    } finally {
      setOtpBusy(false);
    }
  };

  const handleVerifyLoginOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!/^\d{6}$/.test(otpLoginCode.trim())) {
      setError('Enter the 6-digit verification code.');
      return;
    }

    try {
      const user = await loginWithOtp({
        identifier: otpLoginTarget || otpLoginIdentifier.trim(),
        channel: otpLoginChannel,
        code: otpLoginCode.trim(),
      });
      redirectByRole(user);
    } catch (err: any) {
      setError(
        err.friendlyMessage ||
          err.response?.data?.error?.message ||
          err.response?.data?.message ||
          err.message ||
          'Invalid or expired verification code.'
      );
    }
  };

  const handlePasswordSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    resetFeedback();
    try {
      const user = await login(email.trim(), password);
      redirectByRole(user);
    } catch (err: any) {
      setError(
        err.response?.data?.error?.message ||
          err.response?.data?.message ||
          'Authentication failed. Check credentials.'
      );
    }
  };

  const handleSendRegisterOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    resetFeedback();

    if (!regName.trim() || !regEmail.trim() || !regPhone.trim() || !regLicense.trim()) {
      setError('Full name, email, phone number, and license number are required.');
      return;
    }

    if (regOtpChannel === 'PHONE' && (!otpProviders || !otpProviders.smsConfigured)) {
      setError('SMS OTP delivery is not configured on the server. Please verify via Email OTP.');
      setRegOtpChannel('EMAIL');
      return;
    }

    const targetContact =
      regOtpChannel === 'PHONE' ? regPhone.trim() : regEmail.trim().toLowerCase();

    setOtpBusy(true);
    try {
      const result = await sendOtp({
        identifier: targetContact,
        channel: regOtpChannel,
        purpose: 'REGISTER',
      });
      setRegOtpTarget(result.target);
      setRegOtpChannel(result.channel);
      setRegStep('VERIFY_OTP');
      setResendCooldown(30);
      setSuccessMessage(
        result.channel === 'EMAIL'
          ? `Verification code emailed to ${result.target}. Check your inbox and enter the 6-digit code.`
          : `Verification code sent via SMS to ${result.target}. Enter the 6-digit code.`
      );
    } catch (err: any) {
      setError(
        err.friendlyMessage ||
          err.response?.data?.error?.message ||
          err.response?.data?.message ||
          err.message ||
          'Failed to dispatch verification OTP.'
      );
    } finally {
      setOtpBusy(false);
    }
  };

  const handleCompleteRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!/^\d{6}$/.test(regOtpCode.trim())) {
      setError('Enter the 6-digit verification code sent to your contact.');
      return;
    }

    setOtpBusy(true);
    try {
      const verified = await verifyOtp({
        identifier: regOtpTarget,
        channel: regOtpChannel,
        purpose: 'REGISTER',
        code: regOtpCode.trim(),
      });

      const user = await register({
        name: regName.trim(),
        email: regEmail.trim().toLowerCase(),
        phone: regPhone.trim(),
        licenseNumber: regLicense.trim(),
        otpTarget: verified.target,
        otpChannel: verified.channel,
        verificationToken: verified.verificationToken,
      });

      redirectByRole(user);
    } catch (err: any) {
      setError(
        err.friendlyMessage ||
          err.response?.data?.error?.message ||
          err.response?.data?.message ||
          err.message ||
          'OTP verification or driver registration failed.'
      );
    } finally {
      setOtpBusy(false);
    }
  };

  const handleDemoLogin = async (role: DemoShowcaseRole) => {
    resetFeedback();
    setDemoBusyRole(role);
    try {
      const user = await demoLogin(role);
      redirectByRole(user);
    } catch (err: any) {
      setError(
        err.response?.data?.error?.message ||
          err.response?.data?.message ||
          err.message ||
          'Demo showcase login failed.'
      );
    } finally {
      setDemoBusyRole(null);
    }
  };

  return (
    <div className="min-h-screen w-screen flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 bg-surface-canvas relative select-none">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>

      {/* Brand Header */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center space-y-2">
        <div className="w-10 h-10 rounded-lg bg-emerald-600 mx-auto flex items-center justify-center text-white shadow-xs">
          <Route className="w-5 h-5" strokeWidth={1.5} />
        </div>
        <h1 className="text-xl font-semibold tracking-tight text-on-surface">
          SmartRoute <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Operations</span>
        </h1>
        <p className="text-xs text-on-surface-variant font-normal">
          Rasulgarh Urban Logistics Hub • Dispatch, fleet & driver terminal
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-surface-lowest dark:bg-obsidian-900 py-6 px-6 sm:px-8 shadow-xs rounded-xl border border-outline-variant/60 dark:border-obsidian-750 space-y-4 transition-colors">
          {/* Top Switcher: Sign In vs Create Driver Account */}
          <div className="flex items-center bg-surface-low dark:bg-obsidian-850 p-1 rounded-lg border border-outline-variant/40 dark:border-obsidian-750">
            <button
              type="button"
              onClick={() => handleModeSwitch('SIGN_IN')}
              className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-colors ${
                authMode === 'SIGN_IN'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch('REGISTER')}
              className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-colors ${
                authMode === 'REGISTER'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Create driver account
            </button>
          </div>

          {/* Error & Success Banners */}
          {error && (
            <div className="p-2.5 bg-red-500/10 border border-red-500/20 rounded-md text-red-600 dark:text-red-400 text-xs font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.5} />
              <span>{error}</span>
            </div>
          )}

          {successMessage && (
            <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-md text-emerald-700 dark:text-emerald-300 text-xs font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.5} />
              <span>{successMessage}</span>
            </div>
          )}

          {/* SIGN IN FLOW */}
          {authMode === 'SIGN_IN' && (
            <div className="space-y-4">
              {/* Sub-mode Toggle: Passwordless OTP vs Corporate Password */}
              <div className="flex items-center justify-between text-xs border-b border-outline-variant/40 dark:border-obsidian-750 pb-2.5">
                <span className="font-medium text-on-surface flex items-center gap-1.5">
                  {signInMethod === 'OTP' ? (
                    <>
                      <KeyRound className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" strokeWidth={1.5} />
                      <span>Passwordless OTP sign-in</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" strokeWidth={1.5} />
                      <span>Password sign-in</span>
                    </>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSignInMethod((prev) => (prev === 'OTP' ? 'PASSWORD' : 'OTP'));
                    resetFeedback();
                    setOtpLoginStep('IDENTIFY');
                    setOtpLoginCode('');
                  }}
                  className="text-emerald-600 dark:text-emerald-400 font-medium hover:underline text-xs"
                >
                  {signInMethod === 'OTP' ? 'Use password' : 'Use email / phone OTP'}
                </button>
              </div>

              {signInMethod === 'OTP' ? (
                otpLoginStep === 'IDENTIFY' ? (
                  <form onSubmit={handleSendLoginOtp} className="space-y-3.5">
                    <Input
                      id="otp-login-identifier"
                      label="Email address or phone number"
                      type="text"
                      required
                      value={otpLoginIdentifier}
                      onChange={(e) => setOtpLoginIdentifier(e.target.value)}
                      placeholder="driver@smartroute.io or +919876543210"
                      leftIcon={<Mail className="w-4 h-4" strokeWidth={1.5} />}
                    />
                    {otpProviders && !otpProviders.emailConfigured && !otpProviders.smsConfigured && (
                      <p className="text-[11px] text-amber-600 dark:text-amber-400">
                        OTP email/SMS delivery is not configured on the server yet. Use{' '}
                        <button
                          type="button"
                          onClick={() => {
                            setSignInMethod('PASSWORD');
                            resetFeedback();
                          }}
                          className="font-medium underline"
                        >
                          password
                        </button>{' '}
                        or Google Sign-In, or configure SMTP in <code className="font-mono">server/.env</code>.
                      </p>
                    )}
                    <Button type="submit" className="w-full font-medium rounded-md" size="md" isLoading={otpBusy}>
                      Send 6-digit sign-in code
                    </Button>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyLoginOtp} className="space-y-3.5">
                    <div className="text-xs text-on-surface-variant flex items-center justify-between">
                      <span>
                        Code sent to <strong className="text-on-surface font-semibold">{otpLoginTarget}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setOtpLoginStep('IDENTIFY');
                          setOtpLoginCode('');
                          resetFeedback();
                        }}
                        className="text-emerald-600 dark:text-emerald-400 font-medium hover:underline flex items-center gap-1"
                      >
                        <ArrowLeft className="w-3 h-3" strokeWidth={1.5} />
                        <span>Change</span>
                      </button>
                    </div>

                    <Input
                      id="otp-login-code"
                      label="6-digit verification code"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={otpLoginCode}
                      onChange={(e) => setOtpLoginCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="123456"
                      leftIcon={<KeyRound className="w-4 h-4" strokeWidth={1.5} />}
                    />

                    <div className="flex items-center justify-between text-xs">
                      <span className="text-on-surface-variant">Did not receive the code?</span>
                      <button
                        type="button"
                        disabled={resendCooldown > 0 || otpBusy}
                        onClick={() => handleSendLoginOtp()}
                        className="text-emerald-600 dark:text-emerald-400 font-medium disabled:opacity-50 flex items-center gap-1 hover:underline font-mono tabular-nums"
                      >
                        <RefreshCw className="w-3 h-3" strokeWidth={1.5} />
                        <span>
                          {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend code'}
                        </span>
                      </button>
                    </div>

                    <Button type="submit" className="w-full font-medium rounded-md" size="md" isLoading={isLoading}>
                      Verify & sign in
                    </Button>
                  </form>
                )
              ) : (
                <form onSubmit={handlePasswordSignIn} className="space-y-3.5">
                  <Input
                    id="corporate-email"
                    label="Work email or phone"
                    type="text"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@smartroute.io"
                    leftIcon={<Mail className="w-4 h-4" strokeWidth={1.5} />}
                  />

                  <Input
                    id="corporate-password"
                    label="Password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    leftIcon={<Lock className="w-4 h-4" strokeWidth={1.5} />}
                  />

                  <Button type="submit" className="w-full font-medium rounded-md" size="md" isLoading={isLoading}>
                    Sign in with password
                  </Button>
                </form>
              )}
            </div>
          )}

          {/* DRIVER OTP-VERIFIED REGISTRATION FLOW */}
          {authMode === 'REGISTER' && (
            <div className="space-y-4">
              {regStep === 'DETAILS' ? (
                <form onSubmit={handleSendRegisterOtp} className="space-y-3.5">
                  <Input
                    id="reg-name"
                    label="Full name"
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Surya Narayan Dash"
                    leftIcon={<UserIcon className="w-4 h-4" strokeWidth={1.5} />}
                  />

                  <Input
                    id="reg-email"
                    label="Email address"
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="driver@smartroute.io"
                    leftIcon={<Mail className="w-4 h-4" strokeWidth={1.5} />}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      id="reg-phone"
                      label="Phone number"
                      type="tel"
                      required
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="+919876543210"
                      leftIcon={<Phone className="w-4 h-4" strokeWidth={1.5} />}
                    />
                    <Input
                      id="reg-license"
                      label="License number"
                      type="text"
                      required
                      value={regLicense}
                      onChange={(e) => setRegLicense(e.target.value)}
                      placeholder="OD02-2026-991"
                      leftIcon={<CreditCard className="w-4 h-4" strokeWidth={1.5} />}
                    />
                  </div>

                  {/* Verification Channel Toggle */}
                  <div className="space-y-1.5">
                    <span className="block text-xs font-medium text-on-surface-variant">
                      Verify account via OTP
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={otpProviders !== null && !otpProviders.emailConfigured}
                        onClick={() => setRegOtpChannel('EMAIL')}
                        className={`py-2 px-3 rounded-md border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                          regOtpChannel === 'EMAIL'
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                            : 'border-outline-variant/60 dark:border-obsidian-750 text-on-surface-variant hover:text-on-surface'
                        }`}
                      >
                        <Mail className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>
                          Email OTP
                          {otpProviders && !otpProviders.emailConfigured ? ' (Off)' : ''}
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={otpProviders === null || !otpProviders.smsConfigured}
                        onClick={() => setRegOtpChannel('PHONE')}
                        className={`py-2 px-3 rounded-md border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                          regOtpChannel === 'PHONE'
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                            : 'border-outline-variant/60 dark:border-obsidian-750 text-on-surface-variant hover:text-on-surface'
                        }`}
                      >
                        <Phone className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>
                          Phone OTP
                          {otpProviders && !otpProviders.smsConfigured ? ' (Off)' : ''}
                        </span>
                      </button>
                    </div>
                    {otpProviders && !otpProviders.emailConfigured && !otpProviders.smsConfigured && (
                      <p className="text-[11px] text-amber-600 dark:text-amber-400">
                        No email SMTP or SMS OTP gateway is configured on the server yet. Use
                        Continue with Google below or configure SMTP in{' '}
                        <code className="font-mono">server/.env</code>.
                      </p>
                    )}
                  </div>

                  <Button type="submit" className="w-full font-medium rounded-md" size="md" isLoading={otpBusy}>
                    Send verification OTP
                  </Button>

                  <p className="text-[11px] text-center text-on-surface-variant">
                    Self-registration provisions a verified driver profile. Admin and fleet manager
                    accounts are provisioned internally.
                  </p>
                </form>
              ) : (
                <form onSubmit={handleCompleteRegistration} className="space-y-3.5">
                  <div className="text-xs text-on-surface-variant flex items-center justify-between">
                    <span>
                      Verify <strong className="text-on-surface font-semibold">{regOtpTarget}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setRegStep('DETAILS');
                        setRegOtpCode('');
                        resetFeedback();
                      }}
                      className="text-emerald-600 dark:text-emerald-400 font-medium hover:underline flex items-center gap-1"
                    >
                      <ArrowLeft className="w-3 h-3" strokeWidth={1.5} />
                      <span>Edit details</span>
                    </button>
                  </div>

                  <Input
                    id="reg-otp-code"
                    label="6-digit verification code"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={regOtpCode}
                    onChange={(e) => setRegOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="123456"
                    leftIcon={<KeyRound className="w-4 h-4" strokeWidth={1.5} />}
                  />

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-on-surface-variant">Did not receive the code?</span>
                    <button
                      type="button"
                      disabled={resendCooldown > 0 || otpBusy}
                      onClick={() => handleSendRegisterOtp()}
                      className="text-emerald-600 dark:text-emerald-400 font-medium disabled:opacity-50 flex items-center gap-1 hover:underline font-mono tabular-nums"
                    >
                      <RefreshCw className="w-3 h-3" strokeWidth={1.5} />
                      <span>
                        {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}
                      </span>
                    </button>
                  </div>

                  <Button
                    type="submit"
                    className="w-full font-medium rounded-md"
                    size="md"
                    isLoading={otpBusy || isLoading}
                  >
                    Verify OTP & create driver account
                  </Button>
                </form>
              )}
            </div>
          )}

          {/* Real Google Identity Services Sign-In */}
          <div className="pt-2 space-y-3">
            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-outline-variant/60 dark:border-obsidian-750"></div>
              <span className="flex-shrink mx-3 text-[11px] font-medium text-on-surface-variant">
                Or continue with Google
              </span>
              <div className="flex-grow border-t border-outline-variant/60 dark:border-obsidian-750"></div>
            </div>

            <GoogleSignInButton
              onCredential={handleGoogleCredential}
              onError={(msg) => setError(msg)}
              disabled={isLoading || otpBusy || demoBusyRole !== null}
            />

            {/* Disclaimer for Google Sign-In */}
            <p className="text-[10px] text-on-surface-variant/70 text-center leading-relaxed">
              <span className="font-medium text-on-surface-variant">Note:</span>{' '}
              If your email is not registered as an Admin or Fleet Manager account in the company
              directory, Google Sign-In will provision or sign you in as a Driver.
            </p>
          </div>

          {/* Demo Showcase Profiles */}
          <div className="pt-3.5 border-t border-outline-variant/60 dark:border-obsidian-750 space-y-2">
            <div className="text-center space-y-0.5">
              <p className="text-[11px] font-medium text-on-surface">
                Demo showcase profiles
              </p>
              <p className="text-[11px] text-on-surface-variant">
                One-click isolated Bhubaneswar walkthrough • Real accounts untouched
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  {
                    role: 'ADMIN' as DemoShowcaseRole,
                    label: 'Admin',
                    subtitle: 'Control Center',
                    icon: Shield,
                  },
                  {
                    role: 'FLEET_MANAGER' as DemoShowcaseRole,
                    label: 'Manager',
                    subtitle: 'Fleet Ops',
                    icon: Truck,
                  },
                  {
                    role: 'DRIVER' as DemoShowcaseRole,
                    label: 'Driver',
                    subtitle: 'Rajesh M.',
                    icon: UserIcon,
                  },
                ] as const
              ).map((card) => {
                const Icon = card.icon;
                const isCardBusy = demoBusyRole === card.role;
                const isDisabled = isLoading || otpBusy || demoBusyRole !== null;

                return (
                  <button
                    key={card.role}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => handleDemoLogin(card.role)}
                    className="border border-outline-variant/60 dark:border-obsidian-750 bg-surface-low dark:bg-obsidian-850 hover:bg-surface-container rounded-md p-2 text-center transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex flex-col items-center justify-center gap-1"
                  >
                    {isCardBusy ? (
                      <Loader2 className="w-4 h-4 animate-spin text-emerald-600 dark:text-emerald-400" strokeWidth={1.5} />
                    ) : (
                      <Icon className="w-4 h-4 text-on-surface-variant" strokeWidth={1.5} />
                    )}
                    <span className="text-xs font-medium text-on-surface leading-tight">
                      {card.label}
                    </span>
                    <span className="text-[10px] text-on-surface-variant leading-tight font-mono">
                      {card.subtitle}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-4 text-center text-xs text-on-surface-variant font-mono">
          SmartRoute Logistics Platform • Rasulgarh Hub, Bhubaneswar (OD)
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
