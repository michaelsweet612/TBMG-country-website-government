/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { AlertTriangle, BellRing, X } from 'lucide-react';
import { EmergencyGuidesPortal } from './components/EmergencyGuidesPortal';
import { HeaderShell } from './components/HeaderShell';
import { InteractiveCityMap } from './components/InteractiveCityMap';
import { LiveChatPortal } from './components/LiveChatPortal';
import { MainDashboard } from './components/MainDashboard';
import { McpdServicesPortal } from './components/McpdServicesPortal';
import { MfaLoginModal } from './components/MfaLoginModal';
import { PrintableDocumentModal } from './components/PrintableDocumentModal';
import { PublicRecordsPortal } from './components/PublicRecordsPortal';
import { TbmgNewsPortal } from './components/TbmgNewsPortal';
import { WeatherAlertsModal } from './components/WeatherAlertsModal';
import {
  CITY_SECTORS,
  EMERGENCY_GUIDES,
  INITIAL_CITIZEN_ACCOUNTS,
  INITIAL_CIVIC_ALERTS,
  INITIAL_DOCUMENT_REQUESTS,
  INITIAL_MCPD_APPOINTMENTS,
  INITIAL_MCPD_CITATIONS,
  INITIAL_REPORTED_ISSUES,
  TBMG6_NEWS_ARTICLES,
  TBMG_NATIONAL_FLAG_IMAGE,
} from './data/civicData';
import {
  ActiveCivicAlert,
  AppSection,
  AppointmentStatus,
  ChatMessage,
  CitizenUser,
  DocumentRequest,
  IssuePriority,
  IssueStatus,
  McpdAppointment,
  McpdCitation,
  NewsArticle,
  PrintableDocumentPayload,
  RecordCatalogItem,
  RecordDeliveryMethod,
  ReportedIssue,
  StoredCitizenAccount,
  UserRole,
  WeatherPushPreferences,
} from './types/civic';
import {
  computeSectorPinCoordinates,
  createTrackingId,
  routeCitizenIssue,
} from './utils/civicLogic';

const STORAGE_KEYS = {
  user: 'maincity_user_v1',
  accounts: 'tbmg_accounts_v1',
  appointments: 'tbmg_appointments_v1',
  citations: 'tbmg_citations_v1',
  issues: 'maincity_issues_v1',
  alerts: 'maincity_alerts_v1',
  records: 'maincity_records_v1',
  chat: 'maincity_chat_v1',
  weatherPrefs: 'maincity_weather_prefs_v1',
  offlineGuides: 'maincity_offline_guides_v1',
  theme: 'maincity_theme',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const INITIAL_CHAT_MESSAGES: ChatMessage[] = [
  {
    id: 'msg-welcome-1',
    sender: 'system',
    senderName: 'TBMG Government Automated Intake Desk',
    text: 'Welcome to the TBMG Official Website Citizen Live Chat. Describe any non-emergency issue (water, roads, noise, streetlights, sanitation, or permits) and we will automatically route it to the responsible TBMG Country department with live status tracking.',
    timestamp: '09:00 TST',
  },
];

export default function App() {
  const [activeSection, setActiveSection] = useState<AppSection>('dashboard');
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  });

  const [accounts, setAccounts] = useState<StoredCitizenAccount[]>(() =>
    readStorage<StoredCitizenAccount[]>(STORAGE_KEYS.accounts, INITIAL_CITIZEN_ACCOUNTS)
  );
  const [user, setUser] = useState<CitizenUser | null>(() => {
    const stored = readStorage<CitizenUser | null>(STORAGE_KEYS.user, null);
    if (!stored) return null;
    return { ...stored, role: stored.role || 'Citizen' };
  });
  const [appointments, setAppointments] = useState<McpdAppointment[]>(() =>
    readStorage<McpdAppointment[]>(STORAGE_KEYS.appointments, INITIAL_MCPD_APPOINTMENTS)
  );
  const [citations, setCitations] = useState<McpdCitation[]>(() =>
    readStorage<McpdCitation[]>(STORAGE_KEYS.citations, INITIAL_MCPD_CITATIONS)
  );
  const [issues, setIssues] = useState<ReportedIssue[]>(() =>
    readStorage<ReportedIssue[]>(STORAGE_KEYS.issues, INITIAL_REPORTED_ISSUES)
  );
  const [alerts, setAlerts] = useState<ActiveCivicAlert[]>(() =>
    readStorage<ActiveCivicAlert[]>(STORAGE_KEYS.alerts, INITIAL_CIVIC_ALERTS)
  );
  const [recordRequests, setRecordRequests] = useState<DocumentRequest[]>(() =>
    readStorage<DocumentRequest[]>(STORAGE_KEYS.records, INITIAL_DOCUMENT_REQUESTS)
  );
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() =>
    readStorage<ChatMessage[]>(STORAGE_KEYS.chat, INITIAL_CHAT_MESSAGES)
  );
  const [weatherPrefs, setWeatherPrefs] = useState<WeatherPushPreferences>(() =>
    readStorage<WeatherPushPreferences>(STORAGE_KEYS.weatherPrefs, {
      enabled: true,
      browserPermission:
        typeof window !== 'undefined' && 'Notification' in window
          ? (Notification.permission as 'default' | 'granted' | 'denied')
          : 'unsupported',
      severeThunderstorm: true,
      flashFlood: true,
      highWind: true,
      winterFreeze: true,
      utilityGridOutage: true,
    })
  );

  const [offlineCachedAt, setOfflineCachedAt] = useState<string>(() => {
    const cached = readStorage<{ cachedAt: string } | null>(STORAGE_KEYS.offlineGuides, null);
    return cached?.cachedAt || 'Today, 09:00 TST';
  });

  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [weatherModalOpen, setWeatherModalOpen] = useState(false);
  const [printableDoc, setPrintableDoc] = useState<PrintableDocumentPayload | null>(null);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [pushToast, setPushToast] = useState<{ title: string; body: string } | null>(null);
  const [chatPreselectedSector, setChatPreselectedSector] = useState<string | undefined>(undefined);
  const [activeNewsArticle, setActiveNewsArticle] = useState<NewsArticle | null>(null);

  // Sync theme to document root & localStorage
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(STORAGE_KEYS.theme, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage quota errors
    }
  }, [isDark]);

  // Persist operational data to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.accounts, JSON.stringify(accounts));
    } catch {}
  }, [accounts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.appointments, JSON.stringify(appointments));
    } catch {}
  }, [appointments]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.citations, JSON.stringify(citations));
    } catch {}
  }, [citations]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
    } catch {}
  }, [user]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.issues, JSON.stringify(issues));
    } catch {}
  }, [issues]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.alerts, JSON.stringify(alerts));
    } catch {}
  }, [alerts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.records, JSON.stringify(recordRequests));
    } catch {}
  }, [recordRequests]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.chat, JSON.stringify(chatMessages));
    } catch {}
  }, [chatMessages]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.weatherPrefs, JSON.stringify(weatherPrefs));
    } catch {}
  }, [weatherPrefs]);

  // Pre-cache essential emergency guides into localStorage on first load
  useEffect(() => {
    try {
      const existing = localStorage.getItem(STORAGE_KEYS.offlineGuides);
      if (!existing) {
        const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        localStorage.setItem(
          STORAGE_KEYS.offlineGuides,
          JSON.stringify({
            cachedAt: `Today, ${nowLabel} TST`,
            guides: EMERGENCY_GUIDES,
          })
        );
      }
    } catch {}
  }, []);

  const handleRefreshOfflineCache = () => {
    const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const stamp = `Today, ${nowLabel} TST`;
    setOfflineCachedAt(stamp);
    try {
      localStorage.setItem(
        STORAGE_KEYS.offlineGuides,
        JSON.stringify({ cachedAt: stamp, guides: EMERGENCY_GUIDES })
      );
    } catch {}
  };

  const handleSubmitEmergencyReport = (payload: {
    category: string;
    priority: IssuePriority;
    sectorId: string;
    location: string;
    description: string;
    reporterName: string;
  }): ReportedIssue => {
    const sector = CITY_SECTORS.find((s) => s.id === payload.sectorId) || CITY_SECTORS[0];
    const sectorCount = issues.filter((i) => i.sectorId === sector.id).length;
    const coords = computeSectorPinCoordinates(sector, sectorCount);
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const isMunicipal811 = payload.priority === 'Standard (811)';
    const created: ReportedIssue = {
      id: createTrackingId(isMunicipal811 ? 'SR' : 'MCPD', issues.length),
      title: `${payload.category} — Sector ${sector.code}`,
      category: payload.category,
      description: payload.description,
      sectorId: sector.id,
      location: payload.location,
      priority: payload.priority,
      status: isMunicipal811 ? 'Auto-Routed' : 'Dispatched',
      assignedDepartment: isMunicipal811
        ? 'RMCPD Municipal Division (811)'
        : 'MCPD Precinct 01 Emergency Dispatch (911)',
      assignedOfficial: isMunicipal811
        ? 'Ofc. L. Chen (RMCPD Unit 811-B)'
        : 'Unit 187-7CSI / Sgt. D. Morales',
      estimatedResolution: isMunicipal811 ? 'Within 4 hours' : 'Active Response (~10 mins)',
      source: 'MCPD Emergency Portal',
      reportedBy: payload.reporterName,
      createdAt: `Today, ${nowTime} TST`,
      updatedAt: `Today, ${nowTime} TST`,
      x: coords.x,
      y: coords.y,
      timeline: [
        {
          step: 'Emergency Report Filed',
          timestamp: `${nowTime} TST`,
          detail: `Submitted via MCPD Dashboard Portal for Sector ${sector.code}.`,
          completed: true,
        },
        {
          step: isMunicipal811 ? 'Routed to RMCPD 811' : 'Precinct 01 Unit Dispatched',
          timestamp: `${nowTime} TST`,
          detail: isMunicipal811
            ? 'Assigned to RMCPD Municipal Patrol Desk.'
            : 'Priority 911 response units assigned and pinned on live city map.',
          completed: true,
        },
        {
          step: 'Field Resolution',
          timestamp: 'Pending',
          detail: 'Awaiting field verification update.',
          completed: false,
        },
      ],
    };

    setIssues((prev) => [created, ...prev]);
    return created;
  };

  const handleQuickMapPinReport = (payload: {
    title: string;
    category: string;
    sectorId: string;
    location: string;
    description: string;
    priority: IssuePriority;
  }) => {
    const sector = CITY_SECTORS.find((s) => s.id === payload.sectorId) || CITY_SECTORS[0];
    const route = routeCitizenIssue(`${payload.category} ${payload.description}`, sector.name);
    const sectorCount = issues.filter((i) => i.sectorId === sector.id).length;
    const coords = computeSectorPinCoordinates(sector, sectorCount);
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const created: ReportedIssue = {
      id: createTrackingId('SR', issues.length),
      title: payload.title,
      category: payload.category,
      description: payload.description,
      sectorId: sector.id,
      location: payload.location,
      priority: route.priority,
      status: 'Auto-Routed',
      assignedDepartment: route.department,
      assignedOfficial: route.officialName,
      estimatedResolution: route.estimatedResolution,
      source: 'Map Pin Report',
      reportedBy: user?.fullName || 'Verified Citizen Reporter',
      createdAt: `Today, ${nowTime} TST`,
      updatedAt: `Today, ${nowTime} TST`,
      x: coords.x,
      y: coords.y,
      timeline: [
        {
          step: 'Map Pin Submitted',
          timestamp: `${nowTime} TST`,
          detail: `Pinned directly onto Sector ${sector.code} (${sector.name}).`,
          completed: true,
        },
        {
          step: 'Auto-Routed',
          timestamp: `${nowTime} TST`,
          detail: `Assigned to ${route.department} (${route.officialName}).`,
          completed: true,
        },
        {
          step: 'Field Resolution',
          timestamp: 'Pending',
          detail: `Estimated SLA: ${route.estimatedResolution}.`,
          completed: false,
        },
      ],
    };

    setIssues((prev) => [created, ...prev]);
  };

  const handleSendChatMessage = (payload: {
    text: string;
    sectorId: string;
    location: string;
  }) => {
    const sector = CITY_SECTORS.find((s) => s.id === payload.sectorId) || CITY_SECTORS[0];
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const route = routeCitizenIssue(payload.text, `Sector ${sector.code} (${sector.name})`);
    const ticketId = createTrackingId(
      route.requiresEmergencyEscalation ? 'MCPD' : 'SR',
      issues.length
    );

    const sectorCount = issues.filter((i) => i.sectorId === sector.id).length;
    const coords = computeSectorPinCoordinates(sector, sectorCount);

    const createdIssue: ReportedIssue = {
      id: ticketId,
      title:
        payload.text.length > 54 ? `${payload.text.slice(0, 52).trim()}…` : payload.text,
      category: route.category,
      description: payload.text,
      sectorId: sector.id,
      location: payload.location,
      priority: route.priority,
      status: route.requiresEmergencyEscalation ? 'Dispatched' : 'Auto-Routed',
      assignedDepartment: route.department,
      assignedOfficial: route.officialName,
      estimatedResolution: route.estimatedResolution,
      source: 'Live Chat Intake',
      reportedBy: user?.fullName || 'Citizen Reporter',
      createdAt: `Today, ${nowTime} TST`,
      updatedAt: `Today, ${nowTime} TST`,
      x: coords.x,
      y: coords.y,
      timeline: [
        {
          step: 'Report Received',
          timestamp: `${nowTime} TST`,
          detail: 'Logged through Live Citizen Chat Desk.',
          completed: true,
        },
        {
          step: 'Auto-Routed',
          timestamp: `${nowTime} TST`,
          detail: `Classified as ${route.category} -> ${route.department}.`,
          completed: true,
        },
        {
          step: 'Official Assigned',
          timestamp: `${nowTime} TST`,
          detail: `Assigned to ${route.officialName}.`,
          completed: true,
        },
        {
          step: 'Field Resolution',
          timestamp: 'Pending',
          detail: `Target SLA: ${route.estimatedResolution}.`,
          completed: false,
        },
      ],
    };

    const citizenMsg: ChatMessage = {
      id: `msg-cit-${Date.now()}`,
      sender: 'citizen',
      senderName: user?.fullName || 'Citizen',
      text: `${payload.text} (${payload.location})`,
      timestamp: `${nowTime} TST`,
    };

    const routingMsg: ChatMessage = {
      id: `msg-sys-${Date.now() + 1}`,
      sender: 'system',
      senderName: 'Automated Routing Desk',
      text: route.acknowledgement,
      timestamp: `${nowTime} TST`,
      ticketId,
      routedDepartment: route.department,
      emergencyEscalation: route.requiresEmergencyEscalation,
    };

    setIssues((prev) => [createdIssue, ...prev]);
    setChatMessages((prev) => [...prev, citizenMsg, routingMsg]);

    // Follow-up confirmation from assigned city official
    window.setTimeout(() => {
      const replyTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const officialMsg: ChatMessage = {
        id: `msg-off-${Date.now() + 2}`,
        sender: 'official',
        senderName: route.officialName,
        text: `Hello${user ? ` ${user.fullName.split(' ')[0]}` : ''}, I have accepted Ticket ${ticketId} for ${payload.location}. Our crew is reviewing your report and status updates are now live on your tracker and the city map.`,
        timestamp: `${replyTime} TST`,
        ticketId,
        routedDepartment: route.department,
      };
      setChatMessages((prev) => [...prev, officialMsg]);
    }, 650);
  };

  const handleAdvanceTicketStatus = (issueId: string) => {
    const order: IssueStatus[] = ['Received', 'Auto-Routed', 'Dispatched', 'In Progress', 'Resolved'];
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setIssues((prev) =>
      prev.map((issue) => {
        if (issue.id !== issueId) return issue;
        const currentIndex = order.indexOf(issue.status);
        const nextStatus = order[Math.min(order.length - 1, currentIndex + 1)];
        const updatedTimeline = issue.timeline.map((t, idx) =>
          idx === issue.timeline.length - 1 && nextStatus === 'Resolved'
            ? { ...t, completed: true, timestamp: `${nowTime} TST`, detail: 'Issue resolved and closed by assigned official.' }
            : t
        );
        return {
          ...issue,
          status: nextStatus,
          estimatedResolution: nextStatus === 'Resolved' ? 'Completed' : issue.estimatedResolution,
          updatedAt: `Today, ${nowTime} TST`,
          timeline: updatedTimeline,
        };
      })
    );
  };

  const handleCreateRecordRequest = (payload: {
    record: RecordCatalogItem;
    requesterName: string;
    citizenTrackingId: string;
    deliveryMethod: RecordDeliveryMethod;
    purpose: string;
  }): DocumentRequest => {
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const instant = payload.record.processingTime.toLowerCase().includes('instant');
    const created: DocumentRequest = {
      id: createTrackingId('REC', recordRequests.length),
      recordId: payload.record.id,
      recordCode: payload.record.code,
      recordTitle: payload.record.title,
      department: payload.record.department,
      requesterName: payload.requesterName,
      citizenTrackingId: payload.citizenTrackingId,
      deliveryMethod: payload.deliveryMethod,
      purpose: payload.purpose,
      status: instant ? 'Ready for Download' : 'Submitted',
      feeTmd: payload.record.feeTmd,
      submittedAt: `Today · ${nowTime} TST`,
      estimatedReady: instant ? 'Available Now' : payload.record.processingTime,
    };
    setRecordRequests((prev) => [created, ...prev]);
    return created;
  };

  const handleRequestWeatherPermission = async () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        const perm = await Notification.requestPermission();
        setWeatherPrefs((prev) => ({
          ...prev,
          enabled: true,
          browserPermission: perm as 'default' | 'granted' | 'denied',
        }));
        return;
      } catch {
        // Fallback to in-portal push notifications
      }
    }
    setWeatherPrefs((prev) => ({ ...prev, enabled: true }));
  };

  const handleDispatchTestWeatherAlert = () => {
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const alertTitle = 'Severe Wind & Lightning Squall Warning — TBMG Country (Sectors 01–05)';
    const alertBody =
      'Gusts up to 58 mph moving across Sectors 01, 02, and 05. Seek indoor shelter and review offline Severe Weather Guide.';

    const newAlert: ActiveCivicAlert = {
      id: `alert-wx-push-${Date.now()}`,
      title: alertTitle,
      severity: 'Severe',
      category: 'Weather',
      affectedSectorIds: ['sector-01', 'sector-02', 'sector-05'],
      issuedBy: 'TBMG 6 Severe Weather Push System',
      issuedAt: `Today, ${nowTime} TST`,
      expiresAt: 'In 3 hours',
      summary: alertBody,
      instructions:
        'Secure outdoor items, avoid Straight Highway exposed spans, and keep TBMG 6 radio (88.4 FM) accessible.',
      x: 372,
      y: 192,
    };

    setAlerts((prev) => [newAlert, ...prev]);
    setBannerDismissed(false);
    setPushToast({ title: alertTitle, body: alertBody });

    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted'
    ) {
      try {
        new Notification(alertTitle, { body: alertBody, icon: '/pwa-192x192.png' });
      } catch {
        // In-portal push toast already shown
      }
    }
  };

  const handleSwitchRole = (newRole: UserRole) => {
    setUser((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        role: newRole,
        badgeNumber:
          newRole === 'MCPD Official'
            ? prev.badgeNumber || 'MCPD-187-7CSI'
            : newRole === 'Records Clerk'
            ? prev.badgeNumber || 'TBMG-REC-4420'
            : undefined,
      };
    });
  };

  const handleRegisterAccount = (newAccount: StoredCitizenAccount) => {
    setAccounts((prev) => [newAccount, ...prev]);
  };

  const handleApproveRecordRequest = (requestId: string) => {
    setRecordRequests((prev) =>
      prev.map((req) =>
        req.id === requestId
          ? { ...req, status: 'Ready for Download', estimatedReady: 'Certified & Available Now' }
          : req
      )
    );
  };

  const handleCreateAppointment = (payload: {
    applicantName: string;
    email: string;
    phone: string;
    citizenTrackingId: string;
    date: string;
    timeSlot: string;
    serviceCategories: string[];
    notes: string;
  }): McpdAppointment => {
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const created: McpdAppointment = {
      id: `APT-2026-${1042 + appointments.length}`,
      organization: 'TBMG National Government',
      applicantName: payload.applicantName,
      email: payload.email,
      phone: payload.phone,
      citizenTrackingId: payload.citizenTrackingId,
      date: payload.date,
      timeSlot: payload.timeSlot,
      location: 'Precinct 01 Civic Core · Consultation Suite 2B',
      serviceCategories: payload.serviceCategories,
      status: 'Confirmed',
      notes: payload.notes,
      agenda: [
        `Verification: Confirm identity & contact details for ${payload.applicantName}.`,
        `Service Consultation: Review scope for ${payload.serviceCategories.join(', ')}.`,
        'Follow-up Protocol: Assign TBMG Country point-of-contact and official tracking milestones.',
      ],
      assignedOfficer: 'Capt. R. Vance (Precinct 01 Civic Liaison)',
      createdAt: `Today · ${nowTime} TST`,
    };
    setAppointments((prev) => [created, ...prev]);
    return created;
  };

  const handleUpdateAppointmentStatus = (appointmentId: string, status: AppointmentStatus) => {
    setAppointments((prev) =>
      prev.map((a) => (a.id === appointmentId ? { ...a, status } : a))
    );
  };

  const handlePayCitation = (citationId: string) => {
    setCitations((prev) =>
      prev.map((cit) =>
        cit.id === citationId
          ? { ...cit, amountPaidTmd: cit.totalBilledTmd, status: 'Paid' }
          : cit
      )
    );
  };

  const handleSubmitCitationAppeal = (
    citationId: string,
    payload: { grounds: string; statement: string; evidenceRef: string; appealBondTmd: number }
  ) => {
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setCitations((prev) =>
      prev.map((cit) =>
        cit.id === citationId
          ? {
              ...cit,
              status: 'Under Appeal',
              appeal: {
                filedAt: `Today · ${nowTime} TST`,
                grounds: payload.grounds,
                statement: payload.statement,
                evidenceRef: payload.evidenceRef,
                appealBondTmd: payload.appealBondTmd,
              },
            }
          : cit
      )
    );
  };

  const handleAdjudicateCitation = (
    citationId: string,
    decision: 'Dismissed' | 'Reduced' | 'Uphold'
  ) => {
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const officerLabel = user
      ? `${user.fullName} (${user.badgeNumber || user.role})`
      : 'MCPD Adjudication Officer';
    setCitations((prev) =>
      prev.map((cit) => {
        if (cit.id !== citationId) return cit;
        if (decision === 'Dismissed') {
          return {
            ...cit,
            totalBilledTmd: 0,
            amountPaidTmd: 0,
            status: 'Dismissed',
            appeal: cit.appeal
              ? {
                  ...cit.appeal,
                  ruling: 'Appeal Granted — Assessment Dismissed in Full ($0.00 TMD)',
                  adjudicatedBy: officerLabel,
                  adjudicatedAt: `Today · ${nowTime} TST`,
                }
              : undefined,
          };
        }
        if (decision === 'Reduced') {
          const reducedTotal = Number((cit.totalBilledTmd * 0.5).toFixed(2));
          return {
            ...cit,
            totalBilledTmd: reducedTotal,
            status: 'Reduced',
            appeal: cit.appeal
              ? {
                  ...cit.appeal,
                  ruling: `Assessment Reduced 50% to $${reducedTotal.toLocaleString()} TMD`,
                  adjudicatedBy: officerLabel,
                  adjudicatedAt: `Today · ${nowTime} TST`,
                }
              : undefined,
          };
        }
        return {
          ...cit,
          status: 'Unpaid',
          appeal: cit.appeal
            ? {
                ...cit.appeal,
                ruling: 'Original Codex Rev. 2026-D Assessment Upheld',
                adjudicatedBy: officerLabel,
                adjudicatedAt: `Today · ${nowTime} TST`,
              }
            : undefined,
        };
      })
    );
  };

  const primarySevereAlert = alerts.find((a) => a.severity === 'Severe') || null;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <HeaderShell
        activeSection={activeSection}
        onSelectSection={(sec) => {
          setActiveSection(sec);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        user={user}
        onOpenLogin={() => setLoginModalOpen(true)}
        onSignOut={() => setUser(null)}
        onSwitchRole={handleSwitchRole}
        onOpenCitizenIdCard={() => {
          if (user) {
            setPrintableDoc({ kind: 'citizen-id', user });
          } else {
            setLoginModalOpen(true);
          }
        }}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
        onOpenWeatherAlerts={() => setWeatherModalOpen(true)}
        severeAlertCount={alerts.length}
        offlineGuidesCached
      />

      {/* Active Severe Weather Banner */}
      {primarySevereAlert && !bannerDismissed && (
        <div
          role="region"
          aria-label="Active severe weather alert"
          className="border-b border-red-200 bg-red-50 dark:border-red-900/60 dark:bg-red-950/50"
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex items-start gap-2.5 text-xs text-red-950 dark:text-red-100">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-700 dark:text-red-400" />
              <div>
                <span className="font-semibold">{primarySevereAlert.title}:</span>{' '}
                <span>{primarySevereAlert.summary}</span>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveSection('map')}
                className="rounded-md bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800 whitespace-nowrap"
              >
                View Shelter Map
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('guides')}
                className="rounded-md border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-900 hover:bg-red-100 whitespace-nowrap dark:border-red-800 dark:bg-red-950 dark:text-red-200"
              >
                Offline Guide
              </button>
              <button
                type="button"
                onClick={() => setBannerDismissed(true)}
                aria-label="Dismiss weather alert banner"
                className="rounded-md p-1 text-red-700 hover:bg-red-100 dark:text-red-300 dark:hover:bg-red-900/60"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Viewport */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        {activeSection === 'dashboard' && (
          <MainDashboard
            user={user}
            issues={issues}
            alerts={alerts}
            recordRequests={recordRequests}
            newsArticles={TBMG6_NEWS_ARTICLES}
            onNavigate={(sec) => {
              setActiveSection(sec);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSubmitEmergencyReport={handleSubmitEmergencyReport}
            onOpenChatWithSector={(sectorId) => {
              setChatPreselectedSector(sectorId);
              setActiveSection('chat');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSelectNewsArticle={(article) => {
              setActiveNewsArticle(article);
              setActiveSection('news');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeSection === 'mcpd' && (
          <McpdServicesPortal
            user={user}
            appointments={appointments}
            citations={citations}
            onCreateAppointment={handleCreateAppointment}
            onUpdateAppointmentStatus={handleUpdateAppointmentStatus}
            onPayCitation={handlePayCitation}
            onSubmitCitationAppeal={handleSubmitCitationAppeal}
            onAdjudicateCitation={handleAdjudicateCitation}
            onOpenPrintable={setPrintableDoc}
            onOpenLogin={() => setLoginModalOpen(true)}
          />
        )}

        {activeSection === 'map' && (
          <div className="space-y-6">
            <div className="border-b border-slate-200 pb-4 dark:border-slate-800">
              <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
                Government of TBMG Country · National Geographic Dispatch · Sectors 01–14
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-100">
                Interactive TBMG Services, Alerts &amp; Real-Time Issues Map
              </h1>
            </div>
            <InteractiveCityMap
              issues={issues}
              alerts={alerts}
              onQuickReportIssue={handleQuickMapPinReport}
              onOpenChatWithSector={(sectorId) => {
                setChatPreselectedSector(sectorId);
                setActiveSection('chat');
              }}
            />
          </div>
        )}

        {activeSection === 'records' && (
          <PublicRecordsPortal
            user={user}
            requests={recordRequests}
            onOpenLogin={() => setLoginModalOpen(true)}
            onCreateRequest={handleCreateRecordRequest}
            onApproveRequest={handleApproveRecordRequest}
            onOpenPrintable={setPrintableDoc}
          />
        )}

        {activeSection === 'chat' && (
          <LiveChatPortal
            user={user}
            messages={chatMessages}
            issues={issues}
            initialSectorId={chatPreselectedSector}
            onSendCitizenMessage={handleSendChatMessage}
            onAdvanceTicketStatus={handleAdvanceTicketStatus}
            onViewMap={() => setActiveSection('map')}
            onOpenEmergencyPortal={() => {
              setActiveSection('dashboard');
              window.setTimeout(() => {
                document
                  .getElementById('mcpd-emergency-portal')
                  ?.scrollIntoView({ behavior: 'smooth' });
              }, 100);
            }}
          />
        )}

        {activeSection === 'news' && (
          <TbmgNewsPortal
            articles={TBMG6_NEWS_ARTICLES}
            activeArticle={activeNewsArticle}
            onSelectArticle={setActiveNewsArticle}
            onOpenChat={() => setActiveSection('chat')}
          />
        )}

        {activeSection === 'guides' && (
          <EmergencyGuidesPortal
            lastCachedAt={offlineCachedAt}
            onRefreshOfflineCache={handleRefreshOfflineCache}
          />
        )}
      </main>

      {/* Quiet Institutional Footer */}
      <footer className="mt-12 border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 dark:text-slate-400">
          <div className="flex items-center gap-3.5">
            <img
              src={TBMG_NATIONAL_FLAG_IMAGE}
              alt="National Flag of TBMG Country"
              className="h-9 w-14 shrink-0 rounded-xs border border-slate-300 object-cover dark:border-slate-700"
            />
            <div>
              <p className="font-semibold text-slate-900 dark:text-slate-100">
                TBMG Official Website · Government of TBMG Country
              </p>
              <p className="mt-0.5">
                Precinct 01 Civic Core · Sectors 01–14 · MCPD Emergency 911 · RMCPD Municipal 811 ·
                Citizen Desk 311
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveSection('records')}
              className="hover:text-slate-900 dark:hover:text-slate-100"
            >
              Public Records
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('guides')}
              className="hover:text-slate-900 dark:hover:text-slate-100"
            >
              Offline Emergency Guides
            </button>
            <button
              type="button"
              onClick={() => setWeatherModalOpen(true)}
              className="hover:text-slate-900 dark:hover:text-slate-100"
            >
              Weather Push Alerts
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('news')}
              className="hover:text-slate-900 dark:hover:text-slate-100"
            >
              TBMG 6 News
            </button>
          </div>
        </div>
      </footer>

      {/* Live Push Notification Toast */}
      {pushToast && (
        <div
          role="alert"
          className="fixed right-4 bottom-4 z-50 w-full max-w-sm rounded-xl border border-red-300 bg-white p-4 shadow-2xl dark:border-red-900 dark:bg-slate-900"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <BellRing className="mt-0.5 h-4 w-4 shrink-0 text-red-700 dark:text-red-400" />
              <div>
                <p className="text-xs font-semibold text-red-700 dark:text-red-400">
                  Severe Weather Push Alert
                </p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {pushToast.title}
                </p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{pushToast.body}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPushToast(null)}
              aria-label="Close push alert notification"
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <MfaLoginModal
        isOpen={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
        accounts={accounts}
        onRegisterAccount={handleRegisterAccount}
        onAuthenticated={(authenticatedUser) => setUser(authenticatedUser)}
      />

      <WeatherAlertsModal
        isOpen={weatherModalOpen}
        onClose={() => setWeatherModalOpen(false)}
        prefs={weatherPrefs}
        onUpdatePrefs={setWeatherPrefs}
        onRequestBrowserPermission={handleRequestWeatherPermission}
        onDispatchTestAlert={handleDispatchTestWeatherAlert}
        activeAlerts={alerts}
      />

      <PrintableDocumentModal
        payload={printableDoc}
        onClose={() => setPrintableDoc(null)}
      />
    </div>
  );
}
