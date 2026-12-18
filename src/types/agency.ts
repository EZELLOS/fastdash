export type UserRole =
  | 'Administrator'
  | 'Management'
  | 'Department Manager'
  | 'Employee'
  | 'Guest / Client';

export type DepartmentName =
  | 'Graphic Design'
  | 'Video Production'
  | 'Website Development'
  | 'SEO & Content'
  | 'Account Executive'
  | 'Marketing'
  | 'Administration';

export type EmployeeStatus =
  | 'Working'
  | 'On Leave'
  | 'Sick Leave'
  | 'Personal Leave'
  | 'Vacation'
  | 'Resigned';

export interface Employee {
  id: string;
  fullName: string;
  nickname: string;
  avatarColor: string;
  position: string;
  department: DepartmentName;
  email: string;
  phone: string;
  startDate: string;
  status: EmployeeStatus;
  role: UserRole;
  leaveQuota: {
    sick: number;
    personal: number;
    vacation: number;
  };
  leaveUsed: {
    sick: number;
    personal: number;
    vacation: number;
  };
  isActive: boolean;
}

export type LeaveType = 'Sick Leave' | 'Personal Leave' | 'Vacation';
export type LeaveApprovalStatus = 'Pending' | 'Approved' | 'Rejected';

export interface LeaveRequest {
  id: string;
  employeeId: string;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  documentName?: string;
  status: LeaveApprovalStatus;
  approvedBy?: string;
  createdAt: string;
}

export type ServiceType =
  | 'Graphic Design'
  | 'Video Production'
  | 'Website Development'
  | 'SEO'
  | 'AEO'
  | 'Digital Marketing';

export interface BrandColor {
  name: string;
  hex: string;
  rgb: string;
  cmyk: string;
}

export interface BrandGuideline {
  primaryColor: BrandColor;
  secondaryColor: BrandColor;
  accentColors: BrandColor[];
  thaiFont: string;
  englishFont: string;
  fontWeights: string;
  brandIdentity: string;
  toneOfVoice: string;
  designReferences: string[];
  designRestrictions: string[];
}

export interface Client {
  id: string;
  companyName: string;
  brandName: string;
  logoColor: string;
  logoUrl?: string;
  contactPerson: string;
  phone: string;
  email: string;
  lineContact: string;
  website: string;
  serviceTypes: ServiceType[];
  status: 'Active' | 'Inactive' | 'Archived';
  monthlyRetainer: number;
  assignedEmployeeIds?: string[];
  notes: string;
  brandGuideline: BrandGuideline;
  createdAt: string;
}

export type ProjectStatus = 'Active' | 'Pending' | 'Completed' | 'Delayed';

export interface Project {
  id: string;
  name: string;
  clientId: string;
  projectType: ServiceType;
  managerId: string;
  teamMemberIds: string[];
  startDate: string;
  endDate: string;
  status: ProjectStatus;
  progress: number;
  budget: number;
  description: string;
}

export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';
export type TaskStatus =
  | 'Pending'
  | 'In Progress'
  | 'Pending Approval'
  | 'In Revision'
  | 'Completed'
  | 'Overdue';

export interface SubtaskItem {
  id: string;
  title: string;
  done: boolean;
}

export interface TaskComment {
  id: string;
  author: string;
  text: string;
  createdAt: string;
}

export interface ApprovalRecord {
  id: string;
  action: 'Submitted' | 'Approved' | 'Rejected' | 'Revision Requested';
  actor: string;
  note: string;
  createdAt: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  projectId: string;
  clientId: string;
  assigneeId: string;
  department: DepartmentName;
  priority: TaskPriority;
  status: TaskStatus;
  startDate: string;
  deadline: string;
  dependsOnTaskId?: string;
  labels?: string[];
  coverColor?: string;
  subtasks: SubtaskItem[];
  comments: TaskComment[];
  attachments: string[];
  approvalHistory: ApprovalRecord[];
}

export type ArtworkStatus =
  | 'New'
  | 'Briefing'
  | 'In Progress'
  | 'Internal Review'
  | 'Client Review'
  | 'Revision'
  | 'Approved'
  | 'Completed';

export interface ArtworkRevision {
  id: string;
  version: string;
  date: string;
  notes: string;
  designerName: string;
}

export interface ArtworkFeedback {
  id: string;
  author: string;
  comment: string;
  revisionPoints: string[];
  status: 'Open' | 'Resolved';
  createdAt: string;
}

export type SourceFileType = 'PSD' | 'AI' | 'Canva' | 'Figma' | 'Google Drive' | 'PDF' | 'ZIP' | 'Other';

export interface ArtworkSourceLink {
  id: string;
  label: string;
  url: string;
  fileType: SourceFileType;
  addedAt: string;
}

export interface MonthlyTimelineRow {
  id: string;
  clientId: string;
  monthKey: string; // e.g. '2026-12'
  title: string;
  barLabel: string;
  startSlot: number; // 1..35 (Week 1..5, S M T W T F S)
  endSlot: number;   // 1..35
  color: string;
}

export type ArtworkReviewerStatus = 'Pending' | 'Approved' | 'Changes Requested';

export interface ArtworkReviewer {
  id: string;
  employeeId?: string;
  name: string;
  roleLabel: string;
  status: ArtworkReviewerStatus;
  note?: string;
  reviewedAt?: string;
}

export interface ArtworkPinComment {
  id: string;
  x: number; // 0..100 percentage of image width
  y: number; // 0..100 percentage of image height
  author: string;
  comment: string;
  resolved: boolean;
  createdAt: string;
}

export interface ArtworkVersionImage {
  id: string;
  version: string;
  imageUrl: string;
  fileName?: string;
  uploadedAt: string;
}

export interface Artwork {
  id: string;
  name: string;
  clientId: string;
  projectId?: string;
  artworkType: string;
  description: string;
  dimensions: string;
  designerId: string;
  startDate: string;
  deadline: string;
  status: ArtworkStatus;
  revisionQuota: number;
  usedRevisions: number;
  previewGradient: string;
  imageUrl?: string;
  previousImageUrl?: string;
  previousVersions?: ArtworkVersionImage[];
  sourceLinks?: ArtworkSourceLink[];
  reviewers?: ArtworkReviewer[];
  pinComments?: ArtworkPinComment[];
  textDesign?: string;
  monthKey?: string; // e.g. '2026-11'
  checklist?: SubtaskItem[];
  referenceFiles: string[];
  sourceFiles: string[];
  finalFiles: string[];
  revisions: ArtworkRevision[];
  feedbacks: ArtworkFeedback[];
}

export type ContentCategory =
  | 'SEO'
  | 'AEO'
  | 'Social Media'
  | 'Content Marketing'
  | 'Video Content'
  | 'Campaign'
  | 'Advertising';

export type ContentWorkflowStatus =
  | 'Idea'
  | 'Planning'
  | 'Writing'
  | 'Reviewing'
  | 'Designing'
  | 'Scheduled'
  | 'Published';

export interface SheetColumn {
  id: string;
  label: string;
}

export interface ContentItem {
  id: string;
  clientId: string;
  websiteId?: string;
  topic: string;
  docTitle?: string;
  /** แยกประเภทบทความ: บทความใหม่ (New) หรือ รีไรท์ (Rewrite) — default 'New' */
  articleType?: 'New' | 'Rewrite';
  bodyContent?: string;
  metaTitle?: string;
  metaDescription?: string;
  slug?: string;
  seoScore?: number;
  aeoScore?: number;
  customFields?: Record<string, string>;
  objective: string;
  targetAudience: string;
  targetKeyword: string;
  category: ContentCategory;
  contentType: string;
  platform: string;
  writerId: string;
  designerId?: string;
  publishDate: string;
  status: ContentWorkflowStatus;
  articleUrl?: string;
  lastUpdated?: string;
  nextReviewDate?: string;
  updateStatus: 'Up to date' | 'Needs Update' | 'Review Due';
  updateNotes?: string;
  metrics: {
    organicTraffic: number;
    clicks: number;
    impressions: number;
    ctr: number;
    keywordRank: number;
    aiVisibility: number;
    socialEngagement: number;
  };
}

export type WebsiteHealth = 'Healthy' | 'Warning' | 'Critical' | 'Offline';

export interface WebsiteChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface WebsiteContentItem {
  id: string;
  section: string;
  status: 'Collected' | 'Partial' | 'Missing';
  note: string;
}

export type WebsiteDailyCheckStatus = 'ok' | 'warning' | 'down';

export interface Website {
  id: string;
  clientId: string;
  name: string;
  url: string;
  websiteType: string;
  cms: string;
  responsibleId: string;
  health: WebsiteHealth;
  annualArticleTarget?: number;
  details?: string;
  hostingManagedByClient?: boolean;
  dailyChecks?: Record<string, WebsiteDailyCheckStatus>;
  /** แสดงในหน้าจัดการเว็บไซต์ / ตรวจรายวัน (default true เพื่อรองรับข้อมูลเดิม) */
  manageWebsite?: boolean;
  /** แสดงในหน้าบทความ AEO / SEO (default true เพื่อรองรับข้อมูลเดิม) */
  manageContent?: boolean;
  monitor: {
    isOnline: boolean;
    httpStatus: number;
    uptimePercent: number;
    responseTimeMs: number;
    sslValidUntil: string;
    lastDowntime: string;
  };
  domain: {
    domainName: string;
    registrar: string;
    registrationDate: string;
    expirationDate: string;
    annualCost: number;
    autoRenewal: boolean;
  };
  hosting: {
    provider: string;
    packageName: string;
    serverIp: string;
    startDate: string;
    expirationDate: string;
    cost: number;
    billingCycle: 'Monthly' | 'Annual';
    storageUsedGb: number;
    storageTotalGb: number;
  };
  maintenance: {
    lastInspection: string;
    nextInspection: string;
    wpUpdated: boolean;
    pluginsUpdated: boolean;
    themeUpdated: boolean;
    backupStatus: 'Verified' | 'Pending' | 'Failed';
    securityScore: number;
    performanceScore: number;
  };
  launchChecklist: WebsiteChecklistItem[];
  contentCollector: WebsiteContentItem[];
}

export interface AssetItem {
  id: string;
  name: string;
  clientId?: string;
  projectId?: string;
  category: 'Logo' | 'Product Image' | 'Brand Guideline' | 'Font' | 'Design Template' | 'Stock Asset' | 'Document';
  fileType: string;
  fileSize: string;
  folder: string;
  uploadedBy: string;
  uploadedAt: string;
  accessLevel: 'Public' | 'Internal' | 'Restricted';
}

export interface ResourceLicense {
  id: string;
  name: string;
  type: 'Software' | 'Stock Photo' | 'AI Tool';
  seats: number;
  monthlyCost: number;
  expirationDate: string;
  responsibleId: string;
  status: 'Active' | 'Expiring Soon';
}

export interface MeetingActionItem {
  id: string;
  title: string;
  assigneeId: string;
  deadline: string;
  convertedTaskId?: string;
  done: boolean;
}

export interface Meeting {
  id: string;
  topic: string;
  clientId: string;
  projectId?: string;
  participantIds: string[];
  dateTime: string;
  location: string;
  meetingLink: string;
  notes: string;
  discussionPoints: string[];
  clientRequirements: string[];
  aiSummary: string;
  actionItems: MeetingActionItem[];
  attachments: string[];
}

export type SubscriptionCategory =
  | 'Software'
  | 'Design Tools'
  | 'Video Editing Tools'
  | 'AI Tools'
  | 'Hosting'
  | 'Domain'
  | 'Cloud Storage'
  | 'Marketing Tools'
  | 'SEO Tools'
  | 'Other Services';

export interface Subscription {
  id: string;
  serviceName: string;
  category: SubscriptionCategory;
  provider: string;
  serviceUrl: string;
  scope: 'Company' | 'Client';
  clientId?: string;
  accountEmail: string;
  responsibleId: string;
  status: 'Active' | 'Expiring Soon' | 'Unused' | 'Cancelled';
  packageName: string;
  price: number;
  billingCycle: 'Monthly' | 'Annual';
  startDate: string;
  expirationDate: string;
  renewalDate: string;
  autoRenewal: boolean;
  paymentMethod: string;
  notes: string;
}

export type NotificationType =
  | 'New Task Assignment'
  | 'Task Status Change'
  | 'Mention & Comment'
  | 'Upcoming Deadline'
  | 'Overdue Task'
  | 'New Client Feedback'
  | 'Revision Request'
  | 'Task Approval'
  | 'Leave Request'
  | 'Leave Approval'
  | 'Domain Expiration'
  | 'Hosting Expiration'
  | 'Subscription Renewal'
  | 'New Meeting'
  | 'Automation Event'
  | 'System Alert';

export type NotificationPriority = 'Low' | 'Normal' | 'High' | 'Urgent';

export interface AppNotification {
  id: string;
  type: NotificationType;
  priority?: NotificationPriority;
  title: string;
  message: string;
  channel: 'In-app' | 'Web Push' | 'Email' | 'LINE';
  isRead: boolean;
  isArchived?: boolean;
  dedupeKey?: string;
  recipientIds?: string[];
  clientId?: string;
  sourceModule?: string;
  sourceId?: string;
  link: string;
  createdAt: string;
}

// FEATURE 3: CENTRALIZED APPROVAL AUDIT
export type ApprovalEntityType = 'Task' | 'Artwork' | 'Content' | 'Leave';
export type ApprovalDecision = 'Approved' | 'Rejected' | 'Revision Requested';

export interface ApprovalAuditRecord {
  id: string;
  entityType: ApprovalEntityType;
  entityId: string;
  entityTitle: string;
  clientId?: string;
  requesterId?: string;
  reviewerId: string;
  reviewerName: string;
  decision: ApprovalDecision;
  comment: string;
  link: string;
  createdAt: string;
}

// FEATURE 4: RECURRING TASKS & AUTOMATION
export type RecurrenceFrequency = 'Daily' | 'Weekly' | 'Monthly' | 'Yearly' | 'Custom';

export interface RecurringTaskRule {
  id: string;
  title: string;
  description: string;
  projectId: string;
  clientId: string;
  assigneeId: string;
  department: DepartmentName;
  priority: TaskPriority;
  frequency: RecurrenceFrequency;
  intervalDays: number;
  weekdays: number[]; // 0=Sun..6=Sat
  startDate: string;
  endDate?: string;
  maxOccurrences?: number;
  occurrencesGenerated: number;
  lastGeneratedDate?: string;
  nextRunDate: string;
  isActive: boolean;
}

export type AutomationTriggerType =
  | 'task_overdue'
  | 'task_approved'
  | 'employee_joined'
  | 'recurring_due'
  | 'domain_expiring'
  | 'task_assigned';

export type AutomationActionType =
  | 'notify_assignee_and_manager'
  | 'create_onboarding_tasks'
  | 'update_task_status'
  | 'generate_recurring_task'
  | 'notify_responsible';

export interface AutomationRule {
  id: string;
  name: string;
  description: string;
  triggerType: AutomationTriggerType;
  conditionLabel: string;
  conditionThresholdDays?: number;
  actionType: AutomationActionType;
  actionLabel: string;
  isEnabled: boolean;
  runCount: number;
  lastRunAt?: string;
}

export interface AutomationExecutionLog {
  id: string;
  ruleId: string;
  ruleName: string;
  triggerEvent: string;
  status: 'Success' | 'Skipped' | 'Failed';
  summary: string;
  errorMessage?: string;
  retryCount: number;
  executedAt: string;
}

// FEATURE 5: TIME TRACKING & WORKLOAD ANALYTICS
export interface TimeEntry {
  id: string;
  employeeId: string;
  taskId?: string;
  projectId?: string;
  clientId?: string;
  startTime: string; // ISO string
  endTime: string; // ISO string
  durationMinutes: number;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface ActiveTimerState {
  employeeId: string;
  taskId?: string;
  projectId?: string;
  clientId?: string;
  description: string;
  startedAt: number; // epoch ms of current active segment
  accumulatedSeconds: number;
  isPaused: boolean;
}

export interface NotificationPreference {
  channel: 'In-app' | 'Web Push' | 'Email' | 'LINE';
  enabled: boolean;
  schedule: string;
  configValue?: string;
}

export interface ActivityLog {
  id: string;
  actor: string;
  action: string;
  module: string;
  target: string;
  createdAt: string;
}

export type SiteMenuGroupKey = 'main' | 'web_content' | 'admin' | 'beta';

export interface SiteMenuOverride {
  label?: string;
  hidden?: boolean;
  group?: SiteMenuGroupKey;
}

export type CustomPageBlockType =
  | 'heading'
  | 'text'
  | 'banner'
  | 'links'
  | 'checklist'
  | 'image'
  | 'button'
  | 'stats'
  | 'accordion'
  | 'embed'
  | 'html'
  | 'divider';

export interface CustomPageBlockStyle {
  align?: 'left' | 'center' | 'right';
  colSpan?: 4 | 6 | 8 | 12; // 12-column grid (12=full, 6=half, 4=1/3, 8=2/3)
  bgColor?: string;
  textColor?: string;
  padding?: 'sm' | 'md' | 'lg';
  radius?: 'none' | 'md' | 'lg' | 'xl';
  fontSize?: 'sm' | 'md' | 'lg' | 'xl';
  /** Optional explicit height in px for 'html' or 'embed' blocks */
  height?: number;
}

export interface CustomPageBlock {
  id: string;
  type: CustomPageBlockType;
  title?: string;
  content?: string;
  tone?: 'purple' | 'success' | 'warning' | 'danger';
  /** Image URL or base64 for 'image' block */
  imageUrl?: string;
  /** Target URL for 'button' or 'embed' block */
  url?: string;
  /** Button variant */
  buttonStyle?: 'primary' | 'secondary' | 'outline';
  /** Visual styling & 12-col layout */
  style?: CustomPageBlockStyle;
  /** List items for links, checklist, stats (label + value), accordion (label + content) */
  items?: Array<{
    id: string;
    label: string;
    url?: string;
    value?: string;
    content?: string;
    done?: boolean;
  }>;
}

export interface CustomSitePage {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  showInSidebar: boolean;
  blocks: CustomPageBlock[];
  updatedAt: string;
}

export interface SiteControlConfig {
  /** Override REQUIRE_LOGIN from inside Settings without editing code */
  requireLogin?: boolean;
  /** Custom primary brand color (defaults to #402D7F) */
  primaryColor?: string;
  /** Custom site logo image (base64 or URL) */
  customLogoUrl?: string;
  /** Days between WordPress plugin update reminders (default 30) */
  wpUpdateCycleDays?: number;
  /** Per-route menu label, visibility, and group overrides */
  menuOverrides?: Record<string, SiteMenuOverride>;
  /** Custom Elementor-style block pages */
  customPages?: CustomSitePage[];
}

export interface SystemSettings {
  companyName: string;
  companyTagline: string;
  timezone: string;
  currency: string;
  lineNotifyToken: string;
  workCategories: string[];
  leaveCategories: string[];
  websiteStatusMonths?: string[];
  siteControl?: SiteControlConfig;
}

export type CredentialCategory = 'Website' | 'CompanyEmail' | 'Software' | 'Subscription';

export interface CredentialItem {
  id: string;
  title: string;
  category: CredentialCategory;
  clientId?: string; // undefined or 'internal' = บัญชีกลางออฟฟิศ
  loginUrl: string;
  username: string;
  password: string;
  note: string;
  adminOnly?: boolean;
  isPinned?: boolean;
  updatedAt: string;
}

export interface QuickReminder {
  id: string;
  title: string;
  /** Local ISO datetime string e.g. '2026-12-09T17:00' */
  remindAt: string;
  done: boolean;
  createdBy: string;
  clientId?: string;
  createdAt: string;
  notifiedFor?: string; // stores remindAt string once fired so snoozing re-arms cleanly
}
