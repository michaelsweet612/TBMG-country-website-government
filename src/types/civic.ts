export type AppSection =
  | 'dashboard'
  | 'map'
  | 'records'
  | 'chat'
  | 'news'
  | 'guides';

export type MfaMethod = 'authenticator' | 'sms' | 'passkey';

export interface CitizenUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  citizenTrackingId: string;
  sectorId: string;
  tier: 'Paid Normality' | 'Standard Resident';
  mfaVerified: boolean;
  mfaMethod: MfaMethod;
  signedInAt: string;
}

export interface CitySector {
  id: string;
  code: string;
  name: string;
  district: string;
  authority: string;
  riskTier: 'Tier I' | 'Tier II' | 'Tier III' | 'Tier IV' | 'Tier V';
  multiplier: number;
  summary: string;
  // Coordinates on 960x560 municipal map canvas
  x: number;
  y: number;
  width: number;
  height: number;
}

export type ServiceFacilityKind =
  | 'police'
  | 'rmcpd'
  | 'medical'
  | 'water'
  | 'records'
  | 'shelter'
  | 'checkpoint';

export interface MunicipalServiceFacility {
  id: string;
  name: string;
  kind: ServiceFacilityKind;
  sectorId: string;
  address: string;
  hours: string;
  phone: string;
  status: 'Operational' | 'High Volume' | 'Restricted';
  x: number;
  y: number;
}

export type AlertSeverity = 'Severe' | 'Advisory' | 'Notice';

export interface ActiveCivicAlert {
  id: string;
  title: string;
  severity: AlertSeverity;
  category: 'Weather' | 'Transit' | 'Utility' | 'Public Safety';
  affectedSectorIds: string[];
  issuedBy: string;
  issuedAt: string;
  expiresAt: string;
  summary: string;
  instructions: string;
  x: number;
  y: number;
  acknowledged?: boolean;
}

export type IssuePriority = 'Emergency (911)' | 'Urgent' | 'Standard (811)' | 'Routine';
export type IssueStatus = 'Received' | 'Auto-Routed' | 'Dispatched' | 'In Progress' | 'Resolved';
export type IssueSource = 'MCPD Emergency Portal' | 'Live Chat Intake' | 'Map Pin Report';

export interface ReportedIssue {
  id: string;
  title: string;
  category: string;
  description: string;
  sectorId: string;
  location: string;
  priority: IssuePriority;
  status: IssueStatus;
  assignedDepartment: string;
  assignedOfficial: string;
  estimatedResolution: string;
  source: IssueSource;
  reportedBy: string;
  createdAt: string;
  updatedAt: string;
  x: number;
  y: number;
  timeline: {
    step: string;
    timestamp: string;
    detail: string;
    completed: boolean;
  }[];
}

export interface ChatMessage {
  id: string;
  sender: 'citizen' | 'system' | 'official';
  senderName: string;
  text: string;
  timestamp: string;
  ticketId?: string;
  routedDepartment?: string;
  emergencyEscalation?: boolean;
}

export interface RecordCatalogItem {
  id: string;
  code: string;
  title: string;
  department: string;
  category: 'Identity & Residency' | 'MCPD & Public Safety' | 'Property & Housing' | 'Water & Infrastructure' | 'Permits & Compliance';
  processingTime: string;
  feeTmd: number;
  requiresMfa: boolean;
  description: string;
}

export type RecordDeliveryMethod = 'Encrypted Portal Download' | 'Precinct 01 Certified Pickup' | 'Registered Municipal Mail';

export interface DocumentRequest {
  id: string;
  recordId: string;
  recordCode: string;
  recordTitle: string;
  department: string;
  requesterName: string;
  citizenTrackingId: string;
  deliveryMethod: RecordDeliveryMethod;
  purpose: string;
  status: 'Submitted' | 'Under Clerk Verification' | 'Ready for Download';
  feeTmd: number;
  submittedAt: string;
  estimatedReady: string;
}

export interface NewsArticle {
  id: string;
  headline: string;
  deck: string;
  category: 'Community' | 'Public Safety' | 'Infrastructure' | 'Weather' | 'City Notices';
  desk: string;
  author: string;
  publishedAt: string;
  readTime: string;
  sectorRefs: string[];
  featured?: boolean;
  imageUrl?: string;
  imageAlt?: string;
  body: string[];
}

export interface EmergencyGuide {
  id: string;
  title: string;
  category: 'Severe Weather' | 'Emergency Dispatch' | 'Medical & Trauma' | 'Water & Utilities' | 'Civic Compliance';
  summary: string;
  lastUpdated: string;
  hotline: string;
  offlineSizeKb: number;
  steps: {
    heading: string;
    detail: string;
  }[];
  criticalContacts: { label: string; value: string }[];
}

export interface WeatherPushPreferences {
  enabled: boolean;
  browserPermission: 'default' | 'granted' | 'denied' | 'unsupported';
  severeThunderstorm: boolean;
  flashFlood: boolean;
  highWind: boolean;
  winterFreeze: boolean;
  utilityGridOutage: boolean;
}

export interface RoutingResult {
  department: string;
  officialName: string;
  priority: IssuePriority;
  category: string;
  estimatedResolution: string;
  requiresEmergencyEscalation: boolean;
  acknowledgement: string;
}
