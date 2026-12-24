import React, { useState } from 'react';
import {
  Bell,
  BookOpen,
  Download,
  IdCard,
  LogOut,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  UserCheck,
  WifiOff,
  X,
} from 'lucide-react';
import { TBMG_NATIONAL_FLAG_IMAGE } from '../data/civicData';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { AppSection, CitizenUser, UserRole } from '../types/civic';

interface HeaderShellProps {
  activeSection: AppSection;
  onSelectSection: (section: AppSection) => void;
  user: CitizenUser | null;
  onOpenLogin: () => void;
  onSignOut: () => void;
  onSwitchRole: (role: UserRole) => void;
  onOpenCitizenIdCard: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenWeatherAlerts: () => void;
  severeAlertCount: number;
  offlineGuidesCached: boolean;
}

const PRIMARY_NAV: { id: AppSection; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'mcpd', label: 'MCPD Services' },
  { id: 'map', label: 'TBMG Map' },
  { id: 'records', label: 'Records' },
  { id: 'chat', label: 'Live Chat' },
  { id: 'news', label: 'TBMG 6 News' },
];

const ROLES: UserRole[] = ['Citizen', 'MCPD Official', 'Records Clerk'];

export const HeaderShell: React.FC<HeaderShellProps> = ({
  activeSection,
  onSelectSection,
  user,
  onOpenLogin,
  onSignOut,
  onSwitchRole,
  onOpenCitizenIdCard,
  isDark,
  onToggleTheme,
  onOpenWeatherAlerts,
  severeAlertCount,
  offlineGuidesCached,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const isOnline = useOnlineStatus();

  const navigate = (section: AppSection) => {
    onSelectSection(section);
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-xs dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-6 sm:px-6">
          {/* Zone 1: National Flag + Official Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="inline-flex min-w-0 items-center gap-2 text-left whitespace-nowrap shrink-0 group sm:gap-3"
          >
            <img
              src={TBMG_NATIONAL_FLAG_IMAGE}
              alt="National Flag of TBMG Country"
              className="h-6 w-9 shrink-0 rounded-xs border border-slate-300 object-cover shadow-xs sm:h-8 sm:w-12 dark:border-slate-700"
            />
            <span className="text-sm font-bold tracking-tight text-slate-900 group-hover:text-blue-700 sm:text-lg dark:text-slate-100 dark:group-hover:text-blue-400">
              TBMG Official Website
            </span>
          </button>

          {/* Zone 2: Concise single-line nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-5 text-sm font-medium"
          >
            {PRIMARY_NAV.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative py-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-blue-700 dark:text-blue-400'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[17px] h-0.5 bg-blue-700 dark:bg-blue-400"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Top-right MFA Citizen Login / Account Area */}
          <div className="flex items-center gap-1.5 shrink-0 sm:gap-2">
            {user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((o) => !o)}
                  aria-expanded={accountMenuOpen}
                  aria-haspopup="menu"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-slate-900 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 sm:gap-2 sm:px-3.5 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  <UserCheck className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                  <span className="max-w-[96px] truncate sm:max-w-[130px]">{user.fullName}</span>
                  <span className="hidden rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold text-blue-800 sm:inline dark:bg-blue-950 dark:text-blue-300">
                    {user.role}
                  </span>
                </button>

                {accountMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-4 shadow-xl dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="border-b border-slate-200 pb-3 dark:border-slate-800">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {user.fullName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{user.email}</p>
                      <p className="mt-1.5 font-mono text-xs text-emerald-700 tabular-nums dark:text-emerald-400">
                        MFA Verified · {user.citizenTrackingId}
                      </p>
                    </div>

                    {/* Local Role Switcher */}
                    <div className="border-b border-slate-200 py-3 dark:border-slate-800">
                      <p className="text-[11px] font-semibold text-slate-500 uppercase dark:text-slate-400">
                        Active Portal Role
                      </p>
                      <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
                        {ROLES.map((r) => (
                          <button
                            key={r}
                            type="button"
                            onClick={() => onSwitchRole(r)}
                            className={`rounded-md px-1.5 py-1.5 text-[11px] font-semibold transition-colors ${
                              user.role === r
                                ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-900 dark:text-blue-300'
                                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                            }`}
                          >
                            {r === 'MCPD Official' ? 'MCPD' : r === 'Records Clerk' ? 'Clerk' : 'Citizen'}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="mt-3 space-y-1">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          onOpenCitizenIdCard();
                        }}
                        className="flex w-full items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-left text-xs font-semibold text-blue-800 hover:bg-blue-100 dark:bg-blue-950/50 dark:text-blue-300 dark:hover:bg-blue-950"
                      >
                        <IdCard className="h-3.5 w-3.5" />
                        <span>Printable TBMG Citizen ID Card</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => navigate('mcpd')}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <span>MCPD Appointments &amp; Citations</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => navigate('records')}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <span>My Public Record Requests</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          onSignOut();
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenLogin}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-2.5 py-2 text-[11px] font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 sm:gap-2 sm:px-4 sm:text-xs dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                <ShieldCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                Sign In (MFA)
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 lg:hidden dark:border-slate-800 dark:text-slate-200"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden dark:border-slate-800 dark:bg-slate-950"
          >
            <div className="flex flex-col gap-1">
              {[...PRIMARY_NAV, { id: 'guides' as AppSection, label: 'Emergency Guides (Offline)' }].map(
                (item) => {
                  const active = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigate(item.id)}
                      className={`rounded-lg px-3 py-2.5 text-left text-sm font-medium ${
                        active
                          ? 'bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                          : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-900'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                }
              )}
            </div>
          </nav>
        )}
      </header>

      {/* Non-sticky Civic Utility Bar: Hotlines, Offline Emergency Guides, Severe Weather Push, Dark Mode, PWA Install */}
      <div className="border-b border-slate-200 bg-slate-100/80 dark:border-slate-800 dark:bg-slate-900/80">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-2 text-xs sm:px-6">
          <div className="flex flex-wrap items-center gap-x-2 text-slate-600 dark:text-slate-300">
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              Government of TBMG Country
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">MCPD Emergency: 911</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">RMCPD Non-Emergency: 811</span>
            <span aria-hidden="true" className="hidden sm:inline">
              ·
            </span>
            <span className="hidden font-mono tabular-nums sm:inline">Citizen Desk: 311</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('guides')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                activeSection === 'guides'
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-slate-700 hover:bg-slate-200/80 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Emergency Guides{offlineGuidesCached ? ' · Offline Ready' : ''}
            </button>

            <button
              type="button"
              onClick={onOpenWeatherAlerts}
              className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-200/80 whitespace-nowrap dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Bell className="h-3.5 w-3.5 text-red-700 dark:text-red-400" />
              Weather Alerts ({severeAlertCount})
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              {isDark ? 'Light Mode' : 'Dark Mode'}
            </button>

            {!isInstalled && isInstallable && (
              <button
                type="button"
                onClick={install}
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                Install App
              </button>
            )}

            {!isInstalled && !isInstallable && isIOS && (
              <button
                type="button"
                onClick={() => setShowIOSGuide(true)}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 whitespace-nowrap dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <Download className="h-3.5 w-3.5" />
                Install on iOS
              </button>
            )}
          </div>
        </div>
      </div>

      {!isOnline && (
        <div
          role="status"
          className="border-b border-amber-300 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-950 dark:border-amber-900 dark:bg-amber-950/70 dark:text-amber-200"
        >
          <span className="inline-flex items-center gap-1.5">
            <WifiOff className="h-3.5 w-3.5" />
            Offline Mode Active — Essential Emergency Guides and your local records remain accessible.
          </span>
        </div>
      )}

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Install TBMG Official Website on iOS
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              1. Tap the <strong>Share</strong> icon in Safari.
              <br />
              2. Select <strong>Add to Home Screen</strong> for instant offline access to emergency
              guides.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-4 w-full rounded-lg bg-slate-900 py-2 text-sm font-medium text-white dark:bg-blue-600"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
};
