export type ModuleId =
  | 'overview'
  | 'blueprints'
  | 'rfis'
  | 'schedule'
  | 'dailyLogs'
  | 'budget'
  | 'qualitySafety'
  | 'subcontractors';

export interface PhotoAttachment {
  id: string;
  name: string;
  originalDataUrl: string;
  annotatedDataUrl?: string;
  caption?: string;
  uploadedAt: string;
}

export interface ProjectMetadata {
  projectName: string;
  projectCode: string;
  siteLocation: string;
  client: string;
  projectManager: string;
  superintendent: string;
  startDate: string;
  completionDate: string;
  contractType: string;
  description: string;
}

export type PinCategory = 'punch' | 'rfi' | 'safety';
export type PinStatus = 'Open' | 'In Review' | 'Resolved';

export interface BlueprintPin {
  id: string;
  sheetId: string;
  xPercent: number;
  yPercent: number;
  category: PinCategory;
  title: string;
  description: string;
  assignee: string;
  dueDate: string;
  status: PinStatus;
  photos: PhotoAttachment[];
}

export interface BlueprintSheet {
  id: string;
  sheetNumber: string;
  title: string;
  revision: string;
  discipline: 'Architectural' | 'Structural' | 'MEP' | 'Civil' | 'Site Plan';
  uploadedAt: string;
  imageType: 'svg-markup' | 'image-dataurl';
  /** Raw SVG markup if built-in or uploaded SVG, or base64 data URL for PNG/JPG */
  source: string;
  width?: number;
  height?: number;
}

export type RfiStatus = 'Open' | 'Pending Response' | 'Answered' | 'Closed';

export interface RfiItem {
  id: string;
  rfiNumber: string;
  subject: string;
  specSection: string;
  question: string;
  submittedBy: string;
  assignedTo: string;
  subcontractorId?: string;
  submittedDate: string;
  dueDate: string;
  costImpact: 'None' | 'TBD' | 'Yes';
  scheduleImpact: 'None' | 'TBD' | 'Yes';
  status: RfiStatus;
  officialResponse: string;
  respondedBy: string;
  respondedDate: string;
}

export type SubmittalStatus =
  | 'Pending'
  | 'Approved'
  | 'Approved as Noted'
  | 'Revise & Resubmit';

export interface SubmittalItem {
  id: string;
  submittalNumber: string;
  title: string;
  csiDivision: string;
  manufacturer: string;
  submittedBy: string;
  reviewer: string;
  submittedDate: string;
  dueDate: string;
  status: SubmittalStatus;
  reviewNotes: string;
}

export interface ScheduleTask {
  id: string;
  name: string;
  phase: string;
  startDate: string;
  durationDays: number;
  subcontractor: string;
  subcontractorId?: string;
  percentComplete: number;
  delayed: boolean;
  delayReason: string;
}

export type WeatherCondition =
  | 'Clear'
  | 'Partly Cloudy'
  | 'Overcast'
  | 'Rain'
  | 'High Wind'
  | 'Extreme Heat';

export interface ManpowerEntry {
  id: string;
  trade: string;
  headcount: number;
  hours: number;
}

export interface EquipmentEntry {
  id: string;
  name: string;
  quantity: number;
  hoursActive: number;
  status: 'Active' | 'Standby' | 'Maintenance';
}

export interface MaterialDeliveryEntry {
  id: string;
  material: string;
  supplier: string;
  quantity: string;
  ticketNumber: string;
  condition: 'Accepted' | 'Partial / Damaged' | 'Rejected';
}

export interface DailyLog {
  id: string;
  date: string;
  author: string;
  weather: WeatherCondition;
  temperature: string;
  manpower: ManpowerEntry[];
  equipment: EquipmentEntry[];
  deliveries: MaterialDeliveryEntry[];
  siteNotes: string;
  delayNotes: string;
  photos: PhotoAttachment[];
}

export interface CostLedgerItem {
  id: string;
  csiCode: string;
  description: string;
  originalBudget: number;
  committedCost: number;
  actualSpend: number;
}

export type ChangeOrderStatus = 'Draft' | 'Pending' | 'Approved' | 'Rejected';

export interface ChangeOrder {
  id: string;
  coNumber: string;
  title: string;
  description: string;
  costImpact: number;
  scheduleImpactDays: number;
  status: ChangeOrderStatus;
  submittedDate: string;
}

export type PunchPriority = 'Low' | 'Medium' | 'High' | 'Critical';
export type PunchStatus = 'Open' | 'In Progress' | 'Ready for Inspection' | 'Closed';

export interface PunchItem {
  id: string;
  itemNumber: string;
  location: string;
  trade: string;
  description: string;
  priority: PunchPriority;
  assignee: string;
  subcontractorId?: string;
  dueDate: string;
  status: PunchStatus;
  photos: PhotoAttachment[];
}

export interface ToolboxTalk {
  id: string;
  date: string;
  topic: string;
  presenter: string;
  attendeesCount: number;
  tradesPresent: string;
  notes: string;
}

export type SafetyRecordType =
  | 'Routine Inspection'
  | 'Hazard Observation'
  | 'Near Miss'
  | 'Incident';

export type SafetyResult = 'Pass' | 'Action Required' | 'Critical';

export interface SafetyRecord {
  id: string;
  date: string;
  type: SafetyRecordType;
  area: string;
  inspector: string;
  result: SafetyResult;
  findings: string;
  status: 'Open' | 'Resolved';
}

export type SubcontractorStatus = 'Active' | 'Onboarding' | 'On Hold' | 'Completed';

export interface Subcontractor {
  id: string;
  companyName: string;
  trade: string;
  licenseNumber: string;
  contractValue: number;
  status: SubcontractorStatus;
  primaryContact: string;
  contactRole: string;
  phone: string;
  email: string;
  address: string;
  insuranceCarrier: string;
  policyNumber: string;
  insuranceExpiry: string;
  coverageAmount: number;
  notes: string;
}

export interface ProjectState {
  schemaVersion: number;
  lastUpdated: string;
  project: ProjectMetadata;
  blueprints: BlueprintSheet[];
  blueprintPins: BlueprintPin[];
  rfis: RfiItem[];
  submittals: SubmittalItem[];
  scheduleTasks: ScheduleTask[];
  dailyLogs: DailyLog[];
  costLedger: CostLedgerItem[];
  changeOrders: ChangeOrder[];
  punchItems: PunchItem[];
  toolboxTalks: ToolboxTalk[];
  safetyRecords: SafetyRecord[];
  subcontractors: Subcontractor[];
}
