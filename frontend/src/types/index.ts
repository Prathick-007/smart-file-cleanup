export type Role = 'user' | 'manager' | 'administrator';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  storage_limit_bytes: number;
  is_active: boolean;
  created_at: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
}

export interface OverviewCardStats {
  total_files_scanned: number;
  total_storage_bytes: number;
  total_storage_formatted: string;
  duplicate_files_found: number;
  recoverable_storage_bytes: number;
  recoverable_storage_formatted: string;
  largest_folder_name: string;
  largest_folder_size_formatted: string;
  empty_folders_count: number;
  active_users_count: number;
  scan_duration_formatted: string;
  detection_accuracy: string;
}

export interface SunburstChildNode {
  name: string;
  value: number;
  value_formatted: string;
  count: number;
}

export interface SunburstCategoryNode {
  name: string;
  value: number;
  value_formatted: string;
  color: string;
  children: SunburstChildNode[];
}

export interface SunburstData {
  name: string;
  total_size: number;
  total_size_formatted: string;
  children: SunburstCategoryNode[];
}

export interface DuplicateSpaceAnalysis {
  duplicate_storage_bytes: number;
  duplicate_storage_formatted: string;
  original_storage_bytes: number;
  original_storage_formatted: string;
  total_storage_bytes: number;
  total_storage_formatted: string;
  recovery_percentage: number;
}

export interface CategoryItem {
  name: string;
  value: number;
  value_formatted: string;
  count: number;
  percentage: number;
  color: string;
}

export interface SizeDistributionItem {
  range_label: string;
  count: number;
  total_size: number;
  total_size_formatted: string;
  color: string;
}

export interface ActivityTimelinePoint {
  date: string;
  created_files: number;
  modified_files: number;
  deleted_files: number;
  growth_mb: number;
}

export interface DuplicateFileItem {
  id: number;
  path: string;
  file_name: string;
  size: number;
  modified_date: string;
  is_quarantined: boolean;
  is_primary: boolean;
}

export interface DuplicateGroup {
  id: number;
  hash: string;
  file_size: number;
  duplicate_count: number;
  recoverable_size: number;
  file_name: string;
  extension: string;
  category: string;
  files: DuplicateFileItem[];
}

export interface SimilarFilePair {
  original: {
    id: number;
    file_name: string;
    path: string;
    size: number;
    extension: string;
    modified_date: string;
  };
  similar: {
    id: number;
    file_name: string;
    path: string;
    size: number;
    extension: string;
    modified_date: string;
  };
  similarity_score: number;
  match_reason: string;
}

export interface LargestFile {
  id: number;
  path: string;
  file_name: string;
  extension: string;
  size: number;
  size_formatted: string;
  category: string;
  modified_date: string;
}

export interface LargestFolder {
  folder_path: string;
  folder_name: string;
  total_size: number;
  total_size_formatted: string;
  file_count: number;
  percentage_of_total: number;
}

export interface QuarantineItem {
  id: number;
  file_id: number;
  file_name: string;
  original_path: string;
  quarantine_path: string;
  file_size: number;
  file_size_formatted: string;
  hash: string;
  status: 'quarantined' | 'restored' | 'permanently_deleted';
  quarantined_at: string;
  restore_deadline: string;
  days_left: number;
}

export interface ScanStatus {
  id: number;
  target_folder: string;
  status: 'idle' | 'scanning' | 'paused' | 'completed' | 'stopped' | 'failed';
  start_time: string | null;
  end_time: string | null;
  files_processed: number;
  total_files: number;
  total_size_bytes: number;
  total_size_formatted: string;
  duplicates_found: number;
  recoverable_bytes: number;
  recoverable_bytes_formatted: string;
  current_file: string | null;
  throughput_fps: number;
  eta_seconds: number;
  progress_percentage: number;
  error_message?: string;
}

export interface DashboardSummaryResponse {
  overview: OverviewCardStats;
  sunburst: SunburstData;
  duplicate_analysis: DuplicateSpaceAnalysis;
  categories: CategoryItem[];
  size_distribution: SizeDistributionItem[];
  timeline: ActivityTimelinePoint[];
}

export type SidebarPage = 
  | 'scan-setup'
  | 'dashboard'
  | 'duplicates'
  | 'similar'
  | 'categories'
  | 'largest-files'
  | 'largest-folders'
  | 'reports'
  | 'quarantine'
  | 'recovery'
  | 'users'
  | 'settings';
