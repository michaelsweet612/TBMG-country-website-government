import React, { useEffect } from 'react';
import { Bell, BellRing, CheckCircle2, CloudLightning, ShieldAlert, X } from 'lucide-react';
import { ActiveCivicAlert, WeatherPushPreferences } from '../types/civic';

interface WeatherAlertsModalProps {
  isOpen: boolean;
  onClose: () => void;
  prefs: WeatherPushPreferences;
  onUpdatePrefs: (next: WeatherPushPreferences) => void;
  onRequestBrowserPermission: () => Promise<void>;
  onDispatchTestAlert: () => void;
  activeAlerts: ActiveCivicAlert[];
}

export const WeatherAlertsModal: React.FC<WeatherAlertsModalProps> = ({
  isOpen,
  onClose,
  prefs,
  onUpdatePrefs,
  onRequestBrowserPermission,
  onDispatchTestAlert,
  activeAlerts,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const toggleCategory = (
    key: keyof Pick<
      WeatherPushPreferences,
      'severeThunderstorm' | 'flashFlood' | 'highWind' | 'winterFreeze' | 'utilityGridOutage'
    >
  ) => {
    onUpdatePrefs({ ...prefs, [key]: !prefs[key] });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="weather-alerts-title"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-5 dark:border-slate-800">
          <div>
            <p className="text-xs font-medium text-red-700 dark:text-red-400">
              TBMG Country Emergency Management · TBMG 6 Weather Desk
            </p>
            <h2
              id="weather-alerts-title"
              className="mt-1 text-xl font-semibold text-slate-900 dark:text-slate-100"
            >
              Severe Weather Push Alerts
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close weather alerts settings"
            className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 px-6 py-5">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Browser &amp; Portal Push Channel
                </p>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                  Status:{' '}
                  <span className="font-medium text-slate-900 dark:text-slate-200">
                    {prefs.enabled
                      ? prefs.browserPermission === 'granted'
                        ? 'System Push Active'
                        : 'In-Portal Push Active'
                      : 'Paused'}
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onRequestBrowserPermission}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  {prefs.enabled ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Alerts Enabled
                    </>
                  ) : (
                    <>
                      <Bell className="h-3.5 w-3.5" />
                      Enable Push Alerts
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Subscribed Alert Channels
            </h3>
            <div className="mt-3 divide-y divide-slate-200 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {(
                [
                  {
                    key: 'severeThunderstorm',
                    label: 'Severe Thunderstorm Warnings',
                    desc: 'High-wind cells, lightning hazards, and storm advisories across Sectors 01–14.',
                  },
                  {
                    key: 'flashFlood',
                    label: 'Flash Flood & Tunnel 7 Advisories',
                    desc: 'Rapid runoff warnings for Sewer Highway Tunnel 7 and Lot 44-B underpasses.',
                  },
                  {
                    key: 'highWind',
                    label: 'High Wind & Structural Gust Alerts',
                    desc: 'Straight Highway bridge gusts and crane safety notices.',
                  },
                  {
                    key: 'winterFreeze',
                    label: 'Winter Freeze & Ice Road Advisories',
                    desc: 'Black-ice alerts and heated community shelter activations.',
                  },
                  {
                    key: 'utilityGridOutage',
                    label: 'Utility & Trustable Water Boil Orders',
                    desc: 'Emergency grid disruptions or mandatory water disinfection notices.',
                  },
                ] as const
              ).map((channel) => (
                <label
                  key={channel.key}
                  className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {channel.label}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{channel.desc}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefs[channel.key]}
                    onChange={() => toggleCategory(channel.key)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-red-200 bg-red-50/70 p-4 dark:border-red-900/60 dark:bg-red-950/30">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5">
                <CloudLightning className="mt-0.5 h-4 w-4 shrink-0 text-red-700 dark:text-red-400" />
                <div>
                  <p className="text-sm font-semibold text-red-950 dark:text-red-200">
                    Test Emergency Weather Dispatch
                  </p>
                  <p className="text-xs text-red-800 dark:text-red-300">
                    Trigger a simulated severe weather push notification and pin it to the active
                    city map.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onDispatchTestAlert}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-red-700 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-red-800 whitespace-nowrap"
              >
                <BellRing className="h-3.5 w-3.5" />
                Send Test Alert
              </button>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Active Municipal Alerts ({activeAlerts.length})
            </h3>
            <div className="mt-2.5 space-y-2.5">
              {activeAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className="rounded-lg border border-slate-200 p-3 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        alert.severity === 'Severe'
                          ? 'text-red-700 dark:text-red-400'
                          : alert.severity === 'Advisory'
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-blue-700 dark:text-blue-400'
                      }`}
                    >
                      <ShieldAlert className="h-3.5 w-3.5" />
                      {alert.severity} · {alert.category}
                    </span>
                    <span className="font-mono text-slate-500 tabular-nums dark:text-slate-400">
                      Expires {alert.expiresAt}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {alert.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                    {alert.summary}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
