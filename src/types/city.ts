export type Language = 'kk' | 'ru' | 'en';

export type UserRole = 'resident' | 'tourist' | 'government';

export type DepartmentId =
  | 'administration'
  | 'service_109'
  | 'emergency'
  | 'transport'
  | 'housing_municipal'
  | 'infrastructure';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department?: DepartmentId;
  preferredLanguage: Language;
  createdAt: string;
  isDemo?: boolean;
  isSuperAdmin?: boolean;
}

export interface DbStats {
  engine: 'SQLite';
  users: number;
  complaints: number;
  camera_incidents: number;
  emergency_alerts: number;
  notifications: number;
  settings: number;
}

export type ComplaintCategory =
  | 'Roads'
  | 'Street lighting'
  | 'Water supply'
  | 'Electricity'
  | 'Garbage'
  | 'Public transportation'
  | 'Environment'
  | 'Public safety'
  | 'Other infrastructure';

export type ComplaintPriority = 'critical' | 'high' | 'medium' | 'low';

export type ComplaintStatus =
  | 'Submitted'
  | 'AI Triaged'
  | 'Assigned'
  | 'In Progress'
  | 'Resolved';

export interface ComplaintRecord {
  id: string;
  trackingCode: string;
  userId: string;
  authorName: string;
  title: string;
  description: string;
  category: ComplaintCategory;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  department: DepartmentId;
  district: string;
  address: string;
  lat: number;
  lng: number;
  photoDataUrl?: string;
  aiSummary?: string;
  aiStructuredReport?: string;
  duplicateOfId?: string | null;
  clusterCount: number;
  source: 'citizen_submission' | 'ai_camera_forward' | 'municipal_seed';
  createdAt: string;
  updatedAt: string;
}

export interface AIClassificationResult {
  summary: string;
  category: ComplaintCategory;
  priority: ComplaintPriority;
  recommendedDepartment: DepartmentId;
  normalizedLocation: string;
  district: string;
  duplicateMatch: {
    isDuplicate: boolean;
    matchedComplaintId: string | null;
    matchedTrackingCode: string | null;
    reason: string;
  };
  structuredReport: string;
  estimatedResolutionHours: number;
}

export type CameraEventType =
  | 'Traffic congestion'
  | 'Road accident'
  | 'Smoke and fire'
  | 'Flooding indicator'
  | 'Road obstruction'
  | 'Garbage accumulation'
  | 'Normal operation';

export interface CameraDetectionBox {
  label: string;
  confidence: number;
  x: number; // 0..1000
  y: number; // 0..1000
  width: number; // 0..1000
  height: number; // 0..1000
  severity: 'critical' | 'warning' | 'info';
}

export interface CameraIncident {
  id: string;
  cameraId: string;
  cameraName: string;
  district: string;
  lat: number;
  lng: number;
  eventType: CameraEventType;
  severity: ComplaintPriority;
  summary: string;
  recommendedDepartment: DepartmentId;
  status: 'Detected' | 'Confirmed' | 'Forwarded to 109' | 'Dismissed';
  forwardedComplaintId?: string;
  boxes: CameraDetectionBox[];
  detectedAt: string;
  source: 'gemini_vision_sample' | 'simulated_cv_stream';
}

export interface EmergencyAlert {
  id: string;
  title: Record<Language, string>;
  description: Record<Language, string>;
  severity: 'critical' | 'warning' | 'advisory';
  zone: string;
  lat: number;
  lng: number;
  radiusMeters: number;
  active: boolean;
  issuedAt: string;
  source: 'demo_sensor_network' | 'operator_broadcast';
}

export interface EmergencyThresholds {
  warningWaterLevelMeters: number;
  criticalWaterLevelMeters: number;
  airQualityWarningAqi: number;
  updatedAt: string;
  updatedBy: string;
}

export interface NotificationItem {
  id: string;
  title: Record<Language, string>;
  message: Record<Language, string>;
  channel: '109' | 'emergency' | 'transport' | 'city';
  createdAt: string;
}

export interface AssistantMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}
