import React, { useEffect, useState } from 'react';
import { KeyRound, Lock, ShieldCheck, Smartphone, X } from 'lucide-react';
import { DEMO_CITIZEN_ACCOUNT, TBMG_NATIONAL_FLAG_IMAGE } from '../data/civicData';
import { CitizenUser, MfaMethod } from '../types/civic';
import { generateDemoTotp, verifyMfaCode } from '../utils/civicLogic';

interface MfaLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthenticated: (user: CitizenUser) => void;
}

export const MfaLoginModal: React.FC<MfaLoginModalProps> = ({
  isOpen,
  onClose,
  onAuthenticated,
}) => {
  const [step, setStep] = useState<'credentials' | 'mfa'>('credentials');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [credError, setCredError] = useState('');

  const [mfaMethod, setMfaMethod] = useState<MfaMethod>('authenticator');
  const [mfaCodeInput, setMfaCodeInput] = useState('');
  const [mfaError, setMfaError] = useState('');
  const [totpState, setTotpState] = useState(() => generateDemoTotp());
  const [smsSent, setSmsSent] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || step !== 'mfa') return;
    setTotpState(generateDemoTotp());
    const interval = window.setInterval(() => {
      setTotpState(generateDemoTotp());
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isOpen, step]);

  if (!isOpen) return null;

  const handleFillDemo = () => {
    setIdentifier(DEMO_CITIZEN_ACCOUNT.email);
    setPassword('MainCity#2026!');
    setCredError('');
  };

  const handleCredentialsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedId = identifier.trim();
    if (!trimmedId) {
      setCredError('Enter your registered email address or Citizen Tracking ID.');
      return;
    }
    if (password.trim().length < 6) {
      setCredError('Password must be at least 6 characters.');
      return;
    }
    setCredError('');
    setMfaError('');
    setMfaCodeInput('');
    setStep('mfa');
  };

  const completeSignIn = (method: MfaMethod) => {
    const trimmed = identifier.trim();
    const isDemo =
      trimmed.toLowerCase() === DEMO_CITIZEN_ACCOUNT.email.toLowerCase() ||
      trimmed.toUpperCase() === DEMO_CITIZEN_ACCOUNT.citizenTrackingId;

    const user: CitizenUser = isDemo
      ? {
          ...DEMO_CITIZEN_ACCOUNT,
          mfaVerified: true,
          mfaMethod: method,
          signedInAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }
      : {
          id: `cit-${Date.now()}`,
          fullName: trimmed.includes('@')
            ? trimmed
                .split('@')[0]
                .replace(/[._-]+/g, ' ')
                .replace(/\b\w/g, (c) => c.toUpperCase())
            : `Citizen ${trimmed.toUpperCase()}`,
          email: trimmed.includes('@') ? trimmed : `${trimmed.toLowerCase()}@tbmg.gov`,
          phone: '555-019-4821',
          citizenTrackingId: trimmed.toUpperCase().startsWith('CIT-')
            ? trimmed.toUpperCase()
            : 'CIT-902-7310',
          sectorId: 'sector-01',
          tier: 'Standard Resident',
          mfaVerified: true,
          mfaMethod: method,
          signedInAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };

    onAuthenticated(user);
    setStep('credentials');
    setIdentifier('');
    setPassword('');
    setMfaCodeInput('');
    onClose();
  };

  const handleMfaSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mfaMethod === 'passkey') {
      completeSignIn('passkey');
      return;
    }
    const currentTotp = generateDemoTotp().code;
    if (!verifyMfaCode(mfaCodeInput, currentTotp)) {
      setMfaError(
        'Invalid 6-digit verification code. Check your authenticator code below and try again.'
      );
      return;
    }
    setMfaError('');
    completeSignIn(mfaMethod);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mfa-login-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-5 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <img
              src={TBMG_NATIONAL_FLAG_IMAGE}
              alt="National Flag of TBMG Country"
              className="h-9 w-14 shrink-0 rounded-xs border border-slate-300 object-cover dark:border-slate-700"
            />
            <div>
              <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
                TBMG Country Identity Gateway · MFA Protected
              </p>
              <h2
                id="mfa-login-title"
                className="mt-0.5 text-lg font-semibold text-slate-900 dark:text-slate-100"
              >
                {step === 'credentials' ? 'TBMG Citizen Sign In' : 'Multi-Factor Verification'}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-6 py-5">
          {step === 'credentials' ? (
            <form onSubmit={handleCredentialsSubmit} noValidate className="space-y-4">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Sign in with your Citizen Tracking ID or email to access certified public records,
                emergency dispatch history, and live support tickets.
              </p>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/60">
                <div className="flex items-center justify-between gap-3">
                  <div className="text-xs text-slate-600 dark:text-slate-300">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      Registered Citizen Demo:
                    </span>{' '}
                    Michael Sweet ({DEMO_CITIZEN_ACCOUNT.citizenTrackingId})
                  </div>
                  <button
                    type="button"
                    onClick={handleFillDemo}
                    className="shrink-0 whitespace-nowrap rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                  >
                    Fill Demo
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-identifier"
                  className="block text-sm font-medium text-slate-800 dark:text-slate-200"
                >
                  Email or Citizen Tracking ID
                </label>
                <input
                  id="login-identifier"
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="michaelsweet612@gmail.com or CIT-902-4418"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-sm font-medium text-slate-800 dark:text-slate-200"
                >
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              </div>

              {credError && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300"
                >
                  {credError}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  <Lock className="h-4 w-4" />
                  Continue to MFA
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleMfaSubmit} noValidate className="space-y-4">
              <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
                {(
                  [
                    { id: 'authenticator', label: 'Authenticator', icon: ShieldCheck },
                    { id: 'sms', label: 'SMS Code', icon: Smartphone },
                    { id: 'passkey', label: 'Passkey', icon: KeyRound },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = mfaMethod === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setMfaMethod(item.id);
                        setMfaError('');
                      }}
                      className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {item.label}
                    </button>
                  );
                })}
              </div>

              {mfaMethod === 'passkey' ? (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
                  <p className="font-medium text-slate-900 dark:text-slate-100">
                    Hardware Passkey Ready
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    Confirm your civic device key for <span className="font-medium">{identifier}</span>{' '}
                    to complete phishing-resistant multi-factor sign in.
                  </p>
                </div>
              ) : (
                <>
                  <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-3.5 dark:border-blue-900/60 dark:bg-blue-950/30">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-medium text-blue-900 dark:text-blue-200">
                          {mfaMethod === 'authenticator'
                            ? 'Live Civic Authenticator Code'
                            : smsSent
                            ? 'SMS Verification Code Dispatched (***-0319)'
                            : 'One-Time SMS Code Preview'}
                        </p>
                        <p
                          data-testid="mfa-demo-code"
                          className="mt-1 font-mono text-lg font-semibold tracking-widest text-blue-950 tabular-nums dark:text-blue-100"
                        >
                          {totpState.code}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-xs text-blue-800 tabular-nums dark:text-blue-300">
                          Refreshes in {totpState.secondsRemaining}s
                        </p>
                        {mfaMethod === 'sms' && (
                          <button
                            type="button"
                            onClick={() => setSmsSent(true)}
                            className="mt-1 text-xs font-medium text-blue-700 underline hover:text-blue-900 dark:text-blue-300"
                          >
                            {smsSent ? 'Resend SMS' : 'Send SMS'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="mfa-code-input"
                      className="block text-sm font-medium text-slate-800 dark:text-slate-200"
                    >
                      Enter 6-Digit Verification Code
                    </label>
                    <input
                      id="mfa-code-input"
                      type="text"
                      inputMode="numeric"
                      maxLength={7}
                      value={mfaCodeInput}
                      onChange={(e) => setMfaCodeInput(e.target.value)}
                      placeholder="000000"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-base tracking-widest text-slate-900 tabular-nums placeholder:text-slate-400 focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                </>
              )}

              {mfaError && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300"
                >
                  {mfaError}
                </p>
              )}

              <div className="flex items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setStep('credentials');
                    setMfaError('');
                  }}
                  className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Back
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Verify &amp; Sign In
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
