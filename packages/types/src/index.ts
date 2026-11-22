export type UserRole = 'citizen' | 'admin' | 'officer';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  phone?: string;
  avatar_url?: string;
  ward?: string;
  points: number;
  badges: string[];
  created_at: string;
  updated_at?: string;
}

export type CivicCategory =
  | 'pothole'
  | 'garbage'
  | 'streetlight'
  | 'water_leakage'
  | 'drainage'
  | 'traffic'
  | 'damaged_road'
  | 'accessibility'
  | 'infrastructure'
  | 'public_safety'
  | 'cctv'
  | 'police'
  | 'theft';

export type IssueSeverity = 'low' | 'medium' | 'high' | 'critical';

export type IssueImportance = 'low' | 'medium' | 'high' | 'critical';

export interface SecurityCriteria {
  cctvCoverage?: 'active_cctv' | 'broken_cctv' | 'cctv_requested' | 'none';
  policePresence?: 'regular_patrol' | 'police_booth_nearby' | 'patrol_requested';
  theftRisk?: 'high_theft_hotspot' | 'snatching_risk' | 'vehicle_theft_risk' | 'safe_zone';
}

export type IssueStatus =
  | 'submitted'
  | 'verified'
  | 'in_progress'
  | 'resolved'
  | 'rejected';

export interface AIAnalysisResult {
  detected_issue: string;
  category: CivicCategory;
  confidence: number;
  severity: IssueSeverity;
  severity_reason: string;
  description_en: string;
  description_hi: string;
  hazards_identified: string[];
  is_emergency: boolean;
  recommended_department: string;
  estimated_resolution_hours: number;
  provider: 'gemini' | 'ollama' | 'rule_based_fallback';
  model_name?: string;
  analyzed_at: string;
}

export interface ComplaintLocation {
  lat: number;
  lng: number;
  address: string;
  ward: string;
  landmark?: string;
}

export interface Complaint {
  id: string;
  tracking_id: string;
  user_id: string;
  user_name?: string;
  user_avatar?: string;
  title: string;
  description: string;
  category: CivicCategory;
  severity: IssueSeverity;
  importance?: IssueImportance;
  importanceScore?: number; // 0 - 100
  securityCriteria?: SecurityCriteria;
  status: IssueStatus;
  location: ComplaintLocation;
  image_urls: string[];
  ai_analysis?: AIAnalysisResult;
  department_id?: string;
  department_name?: string;
  assigned_to?: string;
  assigned_officer_name?: string;
  upvotes: number;
  upvoted_by?: string[];
  resolution_notes?: string;
  resolution_images?: string[];
  citizen_feedback_rating?: number;
  citizen_feedback_comment?: string;
  is_duplicate?: boolean;
  duplicate_of_id?: string;
  created_at: string;
  updated_at: string;
  resolved_at?: string;
}

export interface ComplaintUpdate {
  id: string;
  complaint_id: string;
  user_id: string;
  user_name: string;
  user_role: UserRole;
  previous_status?: IssueStatus;
  new_status?: IssueStatus;
  comment: string;
  attachments?: string[];
  created_at: string;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  description: string;
  head_officer: string;
  contact_email: string;
  contact_phone: string;
  active_issues: number;
  resolved_issues: number;
  avg_resolution_hours: number;
}

export interface CommunityInitiative {
  id: string;
  title: string;
  description: string;
  category: string;
  ward: string;
  location_name: string;
  event_date: string;
  target_volunteers: number;
  registered_volunteers: number;
  status: 'upcoming' | 'ongoing' | 'completed' | 'cancelled';
  organizer_id: string;
  organizer_name: string;
  image_url?: string;
  points_reward: number;
  created_at: string;
}

export interface VolunteerRegistration {
  id: string;
  initiative_id: string;
  user_id: string;
  user_name: string;
  registered_at: string;
  attended?: boolean;
}

export interface AuditLog {
  id: string;
  user_id: string;
  user_name: string;
  user_role: UserRole;
  action: string;
  entity_type: 'complaint' | 'user' | 'department' | 'initiative' | 'system';
  entity_id: string;
  details: Record<string, any>;
  ip_address?: string;
  created_at: string;
}

export interface CivicNotification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: 'status_change' | 'assignment' | 'upvote' | 'community' | 'alert';
  link?: string;
  read: boolean;
  created_at: string;
}

export interface WardSummary {
  ward: string;
  name: string;
  zone: string;
  total_issues: number;
  resolved_issues: number;
  pending_issues: number;
  health_score: number; // 0 - 100
  active_citizens: number;
}

export interface AnalyticsData {
  total_complaints: number;
  pending_complaints: number;
  in_progress_complaints: number;
  resolved_complaints: number;
  avg_resolution_days: number;
  category_breakdown: Record<CivicCategory, number>;
  severity_breakdown: Record<IssueSeverity, number>;
  ward_health: WardSummary[];
  monthly_trends: { month: string; reported: number; resolved: number }[];
  hourly_activity: { hour: string; count: number }[];
}

export interface LocalDraft {
  id: string;
  title: string;
  description: string;
  category: CivicCategory;
  severity: IssueSeverity;
  location: ComplaintLocation;
  local_image_paths: string[];
  ai_analysis?: AIAnalysisResult;
  created_at: string;
  updated_at: string;
  sync_status: 'draft' | 'pending' | 'failed';
  error_message?: string;
}

export interface SyncQueueItem {
  id: string;
  action: 'create' | 'update_status' | 'add_comment' | 'upvote';
  entity: 'complaint' | 'comment';
  payload: any;
  retry_count: number;
  last_attempt?: string;
  created_at: string;
  status: 'pending' | 'syncing' | 'synced' | 'failed';
}

export interface FilterOptions {
  category?: CivicCategory | 'all';
  severity?: IssueSeverity | 'all';
  status?: IssueStatus | 'all';
  ward?: string | 'all';
  department_id?: string | 'all';
  searchQuery?: string;
  startDate?: string;
  endDate?: string;
  sortBy?: 'created_at' | 'severity' | 'upvotes';
  sortOrder?: 'asc' | 'desc';
}
