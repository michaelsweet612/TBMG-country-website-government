import {
  CitySector,
  IssuePriority,
  IssueStatus,
  RecordDeliveryMethod,
  ReportedIssue,
  RoutingResult,
} from '../types/civic';

/**
 * Generates a deterministic 6-digit MFA code synced to 30-second intervals
 * so citizens can verify multi-factor authentication reliably without an external SMS gateway.
 */
export function generateDemoTotp(nowMs: number = Date.now()): {
  code: string;
  secondsRemaining: number;
} {
  const step = Math.floor(nowMs / 30000);
  const secondsRemaining = 30 - (Math.floor(nowMs / 1000) % 30);
  // Deterministic linear congruential hash scoped to 6 digits
  const hashed = ((step * 1103515245 + 12345) >>> 0) % 900000 + 100000;
  return {
    code: String(hashed),
    secondsRemaining,
  };
}

export function verifyMfaCode(input: string, expectedCode: string): boolean {
  const cleaned = input.replace(/\s+/g, '').trim();
  if (!/^\d{6}$/.test(cleaned)) {
    return false;
  }
  return cleaned === expectedCode;
}

export function createTrackingId(prefix: 'MCPD' | 'SR' | 'REC', existingCount: number): string {
  const base = prefix === 'MCPD' ? 8850 : prefix === 'SR' ? 4110 : 7760;
  return `${prefix}-2026-${base + existingCount + 1}`;
}

/**
 * Automated Routing Engine for non-emergency citizen live chat reports.
 * Evaluates message content to assign the proper municipal department, official, SLA,
 * and flags life-safety emergencies for immediate 911 MCPD escalation.
 */
export function routeCitizenIssue(message: string, sectorName: string): RoutingResult {
  const lower = message.toLowerCase();

  const emergencyKeywords = [
    'gun',
    'shooting',
    'weapon',
    'fire',
    'explosion',
    'bleeding',
    'unconscious',
    'robbery',
    'assault',
    'armed',
    'heart attack',
    'stabbing',
  ];
  if (emergencyKeywords.some((kw) => lower.includes(kw))) {
    return {
      department: 'MCPD Precinct 01 Emergency Dispatch (911)',
      officialName: 'Sgt. D. Morales (Priority 911 Desk)',
      priority: 'Emergency (911)',
      category: 'Emergency Escalation (911)',
      estimatedResolution: 'Immediate Dispatch (< 5 mins)',
      requiresEmergencyEscalation: true,
      acknowledgement: `Urgent safety keywords detected for ${sectorName}. Your report has been flagged for immediate 911 MCPD / MCES Emergency Dispatch. Please call 911 directly or use the Emergency Reporting Portal if you are in immediate danger.`,
    };
  }

  const waterKeywords = [
    'water',
    'leak',
    'pipe',
    'hydrant',
    'flood',
    'drain',
    'sewer',
    'boil',
    'pressure',
    'cloudy',
  ];
  if (waterKeywords.some((kw) => lower.includes(kw))) {
    return {
      department: 'Trustable Water Initiative',
      officialName: 'Eng. H. Patel (Water Operations)',
      priority: 'Urgent',
      category: 'Water & Drainage',
      estimatedResolution: 'Within 2 hours',
      requiresEmergencyEscalation: false,
      acknowledgement: `Automatically routed to the Trustable Water Initiative for ${sectorName}. Eng. H. Patel’s field crew has been notified and your live status tracker is now active.`,
    };
  }

  const policeNonEmergencyKeywords = [
    'noise',
    'loud',
    'neighbor',
    'dispute',
    'parking',
    'vandalism',
    'graffiti',
    'loitering',
    '811',
    'suspicious',
    'barking',
    'trespass',
  ];
  if (policeNonEmergencyKeywords.some((kw) => lower.includes(kw))) {
    return {
      department: 'RMCPD Municipal Division (811)',
      officialName: 'Ofc. L. Chen (RMCPD Unit 811-B)',
      priority: 'Standard (811)',
      category: 'Municipal Policing (811)',
      estimatedResolution: 'Within 4 hours',
      requiresEmergencyEscalation: false,
      acknowledgement: `Automatically routed to RMCPD Municipal Division (811) for ${sectorName} under the Main City Jurisdictional Split. Ofc. L. Chen’s municipal patrol desk has received your ticket.`,
    };
  }

  const transitKeywords = [
    'pothole',
    'street',
    'streetlight',
    'lamp',
    'traffic',
    'signal',
    'highway',
    'sidewalk',
    'sign',
    'road',
    'crosswalk',
    'bus',
  ];
  if (transitKeywords.some((kw) => lower.includes(kw))) {
    return {
      department: 'Department of Transit & Highways',
      officialName: 'Tech. R. Gomez (Transit Maintenance)',
      priority: 'Standard (811)',
      category: 'Transit & Lighting',
      estimatedResolution: 'Within 24 hours',
      requiresEmergencyEscalation: false,
      acknowledgement: `Automatically routed to the Department of Transit & Highways for ${sectorName}. Field maintenance crews have logged the coordinates on the live city map.`,
    };
  }

  const recordsKeywords = [
    'record',
    'document',
    'permit',
    'certificate',
    'birth',
    'deed',
    'lien',
    'citation',
    'appeal',
    'appointment',
  ];
  if (recordsKeywords.some((kw) => lower.includes(kw))) {
    return {
      department: 'Office of Public Records & Permits',
      officialName: 'Clerk M. Alverez (Records Intake)',
      priority: 'Routine',
      category: 'Records & Permits',
      estimatedResolution: 'Within 1 business day',
      requiresEmergencyEscalation: false,
      acknowledgement: `Automatically routed to the Office of Public Records & Permits. Clerk M. Alverez will respond in this thread, or you can request certified documents directly in the Records tab.`,
    };
  }

  return {
    department: 'Municipal Housing & Sanitation Services',
    officialName: 'Supv. T. Brooks (Civic Operations)',
    priority: 'Routine',
    category: 'Civic Services & Sanitation',
    estimatedResolution: 'Within 24–48 hours',
    requiresEmergencyEscalation: false,
    acknowledgement: `Automatically routed to Municipal Housing & Sanitation Services for ${sectorName}. Supv. T. Brooks has logged your ticket and posted it to the real-time resolution map.`,
  };
}

export interface EmergencyReportDraft {
  category: string;
  priority: IssuePriority;
  sectorId: string;
  location: string;
  description: string;
  reporterName: string;
}

export function validateEmergencyReport(draft: EmergencyReportDraft): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!draft.category.trim()) {
    errors.category = 'Select an incident category.';
  }
  if (!draft.sectorId.trim()) {
    errors.sectorId = 'Select the affected city sector.';
  }
  if (draft.location.trim().length < 4) {
    errors.location = 'Provide a street address, cross street, or building lot.';
  }
  if (draft.description.trim().length < 12) {
    errors.description = 'Describe the incident in at least 12 characters so dispatchers can route units.';
  }
  return errors;
}

export interface RecordRequestDraft {
  recordId: string;
  requesterName: string;
  citizenTrackingId: string;
  deliveryMethod: RecordDeliveryMethod;
  purpose: string;
}

export function validateRecordRequest(draft: RecordRequestDraft): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!draft.recordId.trim()) {
    errors.recordId = 'Choose an official document to request.';
  }
  if (draft.requesterName.trim().length < 2) {
    errors.requesterName = 'Enter the full legal name of the requester.';
  }
  if (!/^[A-Za-z0-9-]{5,}$/.test(draft.citizenTrackingId.trim())) {
    errors.citizenTrackingId = 'Enter a valid Citizen Tracking ID (e.g., CIT-902-4418).';
  }
  if (draft.purpose.trim().length < 6) {
    errors.purpose = 'Briefly state the purpose of this records request.';
  }
  return errors;
}

/**
 * Canonical MCPD Billing Formula from Master Enforcement Codex Rev. 2026-D Section 6.1:
 * Total_Billed_TMD = (Base_Fine_TMD * Sector_Multiplier) + Ghost_Tax + Spectator_Tax + Medic_Billing + Late_Penalty + Appeal_Bond
 */
export interface CitationAssessmentInput {
  baseFineTmd: number;
  sectorMultiplier: number;
  includeGhostTax: boolean;
  spectatorCount: number;
  medicBulletRounds: number;
  isOverdue: boolean;
  includeAppealBond: boolean;
}

export interface CitationAssessmentBreakdown {
  sectorAdjustedBase: number;
  ghostTax: number;
  spectatorTax: number;
  medicBilling: number;
  latePenalty: number;
  appealBond: number;
  totalBilledTmd: number;
}

export function calculateCitationAssessment(
  input: CitationAssessmentInput
): CitationAssessmentBreakdown {
  const sectorAdjustedBase = Number((input.baseFineTmd * input.sectorMultiplier).toFixed(2));
  const ghostTax = input.includeGhostTax ? 14250 : 0;
  const spectatorTax = Math.max(0, Math.floor(input.spectatorCount)) * 150;
  const medicBilling = Number((Math.max(0, Math.floor(input.medicBulletRounds)) * 42.5).toFixed(2));
  const latePenalty = input.isOverdue ? Number((sectorAdjustedBase * 0.15).toFixed(2)) : 0;
  const appealBond = input.includeAppealBond
    ? Number(Math.max(5000, sectorAdjustedBase * 0.2).toFixed(2))
    : 0;
  const totalBilledTmd = Number(
    (sectorAdjustedBase + ghostTax + spectatorTax + medicBilling + latePenalty + appealBond).toFixed(2)
  );

  return {
    sectorAdjustedBase,
    ghostTax,
    spectatorTax,
    medicBilling,
    latePenalty,
    appealBond,
    totalBilledTmd,
  };
}

export interface MapIssueFilter {
  sectorId: string;
  status: 'All' | IssueStatus;
  priority: 'All' | IssuePriority;
  query: string;
}

export function filterMapIssues(issues: ReportedIssue[], filters: MapIssueFilter): ReportedIssue[] {
  const q = filters.query.trim().toLowerCase();
  return issues.filter((issue) => {
    if (filters.sectorId !== 'all' && issue.sectorId !== filters.sectorId) return false;
    if (filters.status !== 'All' && issue.status !== filters.status) return false;
    if (filters.priority !== 'All' && issue.priority !== filters.priority) return false;
    if (
      q &&
      !issue.title.toLowerCase().includes(q) &&
      !issue.location.toLowerCase().includes(q) &&
      !issue.id.toLowerCase().includes(q) &&
      !issue.assignedDepartment.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });
}

export function computeSectorPinCoordinates(
  sector: CitySector,
  existingCountInSector: number
): { x: number; y: number } {
  const offsetIndex = existingCountInSector % 6;
  const col = offsetIndex % 3;
  const row = Math.floor(offsetIndex / 3);
  const usableWidth = Math.max(40, sector.width - 40);
  const x = Math.round(sector.x + 22 + (usableWidth * (col + 0.5)) / 3);
  const minY = sector.y + 52;
  const maxY = Math.max(minY + 8, sector.y + sector.height - 22);
  const y = Math.round(row === 0 ? minY + (maxY - minY) * 0.25 : minY + (maxY - minY) * 0.8);
  return { x, y };
}

export interface CitizenRegistrationDraft {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  sectorId: string;
}

export function validateCitizenRegistration(
  draft: CitizenRegistrationDraft,
  existingEmails: string[]
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (draft.fullName.trim().length < 2) {
    errors.fullName = 'Enter your full legal name.';
  }
  const email = draft.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Enter a valid email address.';
  } else if (existingEmails.some((e) => e.toLowerCase() === email)) {
    errors.email = 'An account with this email is already registered.';
  }
  if (draft.phone.replace(/\D/g, '').length < 7) {
    errors.phone = 'Enter a valid phone number for MFA recovery.';
  }
  if (draft.password.trim().length < 8) {
    errors.password = 'Password must be at least 8 characters long.';
  }
  if (!draft.sectorId.trim()) {
    errors.sectorId = 'Select your home TBMG sector.';
  }
  return errors;
}

export function createCitizenTrackingId(existingCount: number): string {
  return `CIT-902-${4420 + existingCount}`;
}

export interface AppointmentDraft {
  applicantName: string;
  email: string;
  phone: string;
  date: string;
  timeSlot: string;
  serviceCategories: string[];
  notes: string;
}

export function validateAppointmentDraft(draft: AppointmentDraft): Record<string, string> {
  const errors: Record<string, string> = {};
  if (draft.applicantName.trim().length < 2) {
    errors.applicantName = 'Enter the applicant full name.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) {
    errors.email = 'Enter a valid contact email.';
  }
  if (draft.phone.replace(/\D/g, '').length < 7) {
    errors.phone = 'Enter a valid contact phone number.';
  }
  if (!draft.date.trim()) {
    errors.date = 'Choose a preferred appointment date.';
  }
  if (!draft.timeSlot.trim()) {
    errors.timeSlot = 'Select an available time slot.';
  }
  if (draft.serviceCategories.length === 0) {
    errors.serviceCategories = 'Select at least one TBMG / MCPD consultation service.';
  }
  return errors;
}

export interface CitationAppealDraft {
  grounds: string;
  statement: string;
  evidenceRef: string;
}

export function validateCitationAppeal(draft: CitationAppealDraft): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!draft.grounds.trim()) {
    errors.grounds = 'Select statutory grounds for appeal.';
  }
  if (draft.statement.trim().length < 15) {
    errors.statement = 'Provide at least 15 characters explaining why this citation should be reviewed.';
  }
  return errors;
}

export function computeStatutoryAppealBond(totalBilledTmd: number, isMunicipalMinor: boolean): number {
  if (isMunicipalMinor) {
    return 25;
  }
  return Number(Math.max(5000, totalBilledTmd * 0.2).toFixed(2));
}

export function generateVerificationSeal(seed: string): string {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const hex = (hash >>> 0).toString(16).toUpperCase().padStart(8, '0');
  return `TBMG-SEAL-${hex}`;
}
