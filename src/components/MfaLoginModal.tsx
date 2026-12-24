import React, { useEffect, useState } from 'react';
import { KeyRound, Lock, ShieldCheck, Smartphone, UserPlus, X } from 'lucide-react';
import { CITY_SECTORS, TBMG_NATIONAL_FLAG_IMAGE } from '../data/civicData';
import { CitizenUser, MfaMethod, StoredCitizenAccount } from '../types/civic';
import {
  createCitizenTrackingId,
  generateDemoTotp,
  validateCitizenRegistration,
  verifyMfaCode,
} from '../utils/civicLogic';

interface MfaLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  accounts: StoredCitizenAccount[];
  onRegisterAccount: (account: StoredCitizenAccount) => void;
  onAuthenticated: (user: CitizenUser) => void;
}

export const MfaLoginModal: React.FC<MfaLoginModalProps> = ({
  isOpen,
  onClose,
  accounts,
  onRegisterAccount,
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  const [step, setStep] = useState<'credentials' | 'mfa'>('credentials');

  // Sign-In state
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [credError, setCredError] = useState('');
  const [pendingAccount, setPendingAccount] = useState<StoredCitizenAccount | null>(null);

  // Registration state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regSectorId, setRegSectorId] = useState('sector-02');
  const [regErrors, setRegErrors] = useState<Record<string, string>>({});

  // MFA state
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

  const handleQuickFillAccount = (account: StoredCitizenAccount) => {
    setMode('signin');
    setIdentifier(account.email);
    setPassword(account.password);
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

    const matched = accounts.find(
      (a) =>
        a.email.toLowerCase() === trimmedId.toLowerCase() ||
        a.citizenTrackingId.toUpperCase() === trimmedId.toUpperCase()
    );

    if (matched && matched.password !== password) {
      setCredError('Incorrect password for this registered TBMG account.');
      return;
    }

    const resolved: StoredCitizenAccount = matched || {
      id: `cit-${Date.now()}`,
      fullName: trimmedId.includes('@')
        ? trimmedId
            .split('@')[0]
            .replace(/[._-]+/g, ' ')
            .replace(/\b\w/g, (c) => c.toUpperCase())
        : `Citizen ${trimmedId.toUpperCase()}`,
      email: trimmedId.includes('@') ? trimmedId : `${trimmedId.toLowerCase()}@tbmg.gov`,
      password,
      phone: '555-019-4821',
      citizenTrackingId: trimmedId.toUpperCase().startsWith('CIT-')
        ? trimmedId.toUpperCase()
        : createCitizenTrackingId(accounts.length),
      sectorId: 'sector-01',
      tier: 'Standard Resident',
      role: 'Citizen',
      createdAt: new Date().toISOString().slice(0, 10),
    };

    setPendingAccount(resolved);
    setCredError('');
    setMfaError('');
    setMfaCodeInput('');
    setStep('mfa');
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errors = validateCitizenRegistration(
      {
        fullName: regName,
        email: regEmail,
        phone: regPhone,
        password: regPassword,
        sectorId: regSectorId,
      },
      accounts.map((a) => a.email)
    );
    if (Object.keys(errors).length > 0) {
      setRegErrors(errors);
      return;
    }

    const newAccount: StoredCitizenAccount = {
      id: `cit-${Date.now()}`,
      fullName: regName.trim(),
      email: regEmail.trim().toLowerCase(),
      password: regPassword,
      phone: regPhone.trim(),
      citizenTrackingId: createCitizenTrackingId(accounts.length),
      sectorId: regSectorId,
      tier: 'Standard Resident',
      role: 'Citizen',
      createdAt: new Date().toISOString().slice(0, 10),
    };

    onRegisterAccount(newAccount);
    setPendingAccount(newAccount);
    setRegErrors({});
    setMfaError('');
    setMfaCodeInput('');
    setStep('mfa');
  };

  const completeSignIn = (method: MfaMethod) => {
    if (!pendingAccount) return;
    const user: CitizenUser = {
      id: pendingAccount.id,
      fullName: pendingAccount.fullName,
      email: pendingAccount.email,
      phone: pendingAccount.phone,
      citizenTrackingId: pendingAccount.citizenTrackingId,
      sectorId: pendingAccount.sectorId,
      tier: pendingAccount.tier,
      role: pendingAccount.role,
      badgeNumber: pendingAccount.badgeNumber,
      mfaVerified: true,
      mfaMethod: method,
      signedInAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    onAuthenticated(user);
    setStep('credentials');
    setMode('signin');
    setIdentifier('');
    setPassword('');
    setRegName('');
    setRegEmail('');
    setRegPhone('');
    setRegPassword('');
    setMfaCodeInput('');
    setPendingAccount(null);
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
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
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
                {step === 'mfa'
                  ? 'Multi-Factor Verification'
                  : mode === 'signin'
                  ? 'TBMG Citizen & Official Sign In'
                  : 'Register TBMG Citizen Account'}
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
            <div className="space-y-4">
              {/* Mode Tabs */}
              <div
                role="tablist"
                aria-label="Account authentication mode"
                className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'signin'}
                  onClick={() => {
                    setMode('signin');
                    setCredError('');
                  }}
                  className={`flex-1 rounded-md py-2 text-xs font-semibold transition-colors ${
                    mode === 'signin'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  Sign In ({accounts.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'register'}
                  onClick={() => {
                    setMode('register');
                    setRegErrors({});
                  }}
                  className={`flex-1 rounded-md py-2 text-xs font-semibold transition-colors ${
                    mode === 'register'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  Register Account
                </button>
              </div>

              {mode === 'signin' ? (
                <form onSubmit={handleCredentialsSubmit} noValidate className="space-y-4">
                  {/* Registered Quick-Fill Selector */}
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/60">
                    <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                      Quick-Fill Local Accounts (Citizen &amp; Official Roles):
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {accounts.slice(0, 4).map((acct) => (
                        <button
                          key={acct.id}
                          type="button"
                          onClick={() => handleQuickFillAccount(acct)}
                          className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                        >
                          {acct.fullName} · {acct.role}
                        </button>
                      ))}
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
                <form onSubmit={handleRegisterSubmit} noValidate className="space-y-3.5">
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Create a local TBMG Country citizen profile with an assigned Citizen Tracking ID
                    and instant printable National ID Card.
                  </p>

                  <div>
                    <label
                      htmlFor="reg-fullname"
                      className="block text-xs font-medium text-slate-800 dark:text-slate-200"
                    >
                      Full Legal Name
                    </label>
                    <input
                      id="reg-fullname"
                      type="text"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="e.g., Jordan Alvarez"
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                    {regErrors.fullName && (
                      <p role="alert" className="mt-1 text-xs text-red-700 dark:text-red-400">
                        {regErrors.fullName}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="reg-email"
                        className="block text-xs font-medium text-slate-800 dark:text-slate-200"
                      >
                        Email Address
                      </label>
                      <input
                        id="reg-email"
                        type="email"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="citizen@tbmg.gov"
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                      {regErrors.email && (
                        <p role="alert" className="mt-1 text-xs text-red-700 dark:text-red-400">
                          {regErrors.email}
                        </p>
                      )}
                    </div>
                    <div>
                      <label
                        htmlFor="reg-phone"
                        className="block text-xs font-medium text-slate-800 dark:text-slate-200"
                      >
                        Phone (MFA Recovery)
                      </label>
                      <input
                        id="reg-phone"
                        type="tel"
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        placeholder="555-019-2240"
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                      {regErrors.phone && (
                        <p role="alert" className="mt-1 text-xs text-red-700 dark:text-red-400">
                          {regErrors.phone}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="reg-sector"
                        className="block text-xs font-medium text-slate-800 dark:text-slate-200"
                      >
                        Home TBMG Sector
                      </label>
                      <select
                        id="reg-sector"
                        value={regSectorId}
                        onChange={(e) => setRegSectorId(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      >
                        {CITY_SECTORS.map((sec) => (
                          <option key={sec.id} value={sec.id}>
                            Sector {sec.code} — {sec.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="reg-password"
                        className="block text-xs font-medium text-slate-800 dark:text-slate-200"
                      >
                        Password (8+ chars)
                      </label>
                      <input
                        id="reg-password"
                        type="password"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Min. 8 characters"
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                      {regErrors.password && (
                        <p role="alert" className="mt-1 text-xs text-red-700 dark:text-red-400">
                          {regErrors.password}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={onClose}
                      className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                    >
                      <UserPlus className="h-4 w-4" />
                      Create &amp; Enroll MFA
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : (
            <form onSubmit={handleMfaSubmit} noValidate className="space-y-4">
              {pendingAccount && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/60">
                  Verifying{' '}
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {pendingAccount.fullName}
                  </span>{' '}
                  · <span className="font-mono">{pendingAccount.citizenTrackingId}</span> (
                  {pendingAccount.role})
                </div>
              )}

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
                    Confirm your TBMG device key for{' '}
                    <span className="font-medium">{pendingAccount?.email}</span> to complete
                    phishing-resistant multi-factor sign in.
                  </p>
                </div>
              ) : (
                <>
                  <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-3.5 dark:border-blue-900/60 dark:bg-blue-950/30">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-medium text-blue-900 dark:text-blue-200">
                          {mfaMethod === 'authenticator'
                            ? 'Live TBMG Authenticator Code'
                            : smsSent
                            ? 'SMS Verification Code Dispatched'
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
