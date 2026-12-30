import { API_BASE_URL } from '../config/env';

const BASE_URL = API_BASE_URL;

export class ApiService {
  private static getToken(): string | null {
    return localStorage.getItem('sfc_auth_token');
  }

  public static async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const token = this.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      if (response.status === 401) {
        localStorage.removeItem('sfc_auth_token');
        localStorage.removeItem('sfc_user_data');
      }
      let errorMsg = 'An unexpected error occurred';
      try {
        const errJson = await response.json();
        errorMsg = errJson.detail || errJson.message || errorMsg;
      } catch {
        errorMsg = response.statusText;
      }
      throw new Error(errorMsg);
    }

    return response.json();
  }

  // Auth endpoints
  static login(credentials: { email: string; password: string }) {
    return this.request<any>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  }

  static register(data: { name: string; email: string; password: string; role?: string }) {
    return this.request<any>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  static getMe() {
    return this.request<any>('/auth/me');
  }

  static getUsers() {
    return this.request<any[]>('/auth/users');
  }

  static updateUserRole(userId: number, role: string) {
    return this.request<any>(`/auth/users/${userId}/role`, {
      method: 'PUT',
      body: JSON.stringify({ role }),
    });
  }

  // Scan endpoints
  static startScan(data: {
    folder_path: string;
    recursive?: boolean;
    exclude_extensions?: string[];
    ignore_hidden?: boolean;
    min_file_size_bytes?: number;
    hash_algorithm?: string;
  }) {
    return this.request<any>('/scan/start', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  static pauseScan(scanId: number) {
    return this.request<any>(`/scan/pause/${scanId}`, { method: 'POST' });
  }

  static resumeScan(scanId: number) {
    return this.request<any>(`/scan/resume/${scanId}`, { method: 'POST' });
  }

  static stopScan(scanId: number) {
    return this.request<any>(`/scan/stop/${scanId}`, { method: 'POST' });
  }

  static getScanStatus() {
    return this.request<any>('/scan/status');
  }

  static getScanHistory() {
    return this.request<any[]>('/scan/history');
  }

  static browseDirectories(path?: string) {
    const q = path ? `?path=${encodeURIComponent(path)}` : '';
    return this.request<any[]>(`/scan/browse${q}`);
  }

  // Dashboard & Analytics
  static getDashboardSummary() {
    return this.request<any>('/dashboard/summary');
  }

  static getDashboardCharts() {
    return this.request<any>('/dashboard/charts');
  }

  // Duplicates
  static getDuplicates(params?: { category?: string; min_size?: number; limit?: number }) {
    const sp = new URLSearchParams();
    if (params?.category) sp.append('category', params.category);
    if (params?.min_size) sp.append('min_size', params.min_size.toString());
    if (params?.limit) sp.append('limit', params.limit.toString());
    const q = sp.toString() ? `?${sp.toString()}` : '';
    return this.request<any[]>(`/duplicates${q}`);
  }

  static getSimilarFiles() {
    return this.request<any[]>('/duplicates/similar');
  }

  // Files & Folders
  static getLargestFiles(limit: number = 50) {
    return this.request<any[]>(`/largest-files?limit=${limit}`);
  }

  static getLargestFolders(limit: number = 30) {
    return this.request<any[]>(`/largest-folders?limit=${limit}`);
  }

  static getStorageCategories() {
    return this.request<any[]>('/storage/categories');
  }

  static getStorageDistribution() {
    return this.request<any[]>('/storage/distribution');
  }

  static getEmptyFolders() {
    return this.request<any[]>('/empty-folders');
  }

  // Quarantine
  static async quarantineFile(fileId: number, reason?: string) {
    const res = await this.request<any>('/quarantine/add', {
      method: 'POST',
      body: JSON.stringify({ file_id: fileId, reason }),
    });
    window.dispatchEvent(new Event('sfc-storage-updated'));
    return res;
  }

  static async restoreQuarantine(quarantineId: number) {
    const res = await this.request<any>('/quarantine/restore', {
      method: 'POST',
      body: JSON.stringify({ quarantine_id: quarantineId }),
    });
    window.dispatchEvent(new Event('sfc-storage-updated'));
    return res;
  }

  static async deletePermanently(quarantineId: number) {
    const res = await this.request<any>(`/quarantine/delete/${quarantineId}`, {
      method: 'DELETE',
    });
    window.dispatchEvent(new Event('sfc-storage-updated'));
    return res;
  }

  static listQuarantine(statusFilter: string = 'quarantined') {
    return this.request<any[]>(`/quarantine/list?status_filter=${statusFilter}`);
  }

  // Reports
  static getStorageReport() {
    return this.request<any>('/reports/storage');
  }

  static getUsersReport() {
    return this.request<any[]>('/reports/users');
  }

  static async downloadReport(format: 'csv' | 'excel' | 'pdf', reportType: string = 'duplicates') {
    const endpointMap: Record<string, string> = {
      csv: `/reports/export/csv?report_type=${encodeURIComponent(reportType)}`,
      excel: `/reports/export/excel?report_type=${encodeURIComponent(reportType)}`,
      pdf: `/reports/export/pdf`,
    };
    const extMap: Record<string, string> = {
      csv: 'csv',
      excel: 'xlsx',
      pdf: 'pdf',
    };

    const token = this.getToken();
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${BASE_URL}${endpointMap[format]}`, { headers });
    if (!response.ok) {
      throw new Error(`Failed to export ${format.toUpperCase()} report`);
    }

    const blob = await response.blob();
    const blobUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = `smart_cleanup_${format === 'pdf' ? 'storage' : reportType}_report.${extMap[format]}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(blobUrl);
  }

  // Upload user files directly (supports files & folders via webkitRelativePath)
  static uploadFiles(files: File[], onProgress?: (pct: number) => void): Promise<any> {
    return new Promise((resolve, reject) => {
      const formData = new FormData();
      files.forEach((file) => {
        const relativeName = (file as any).webkitRelativePath || file.name;
        formData.append('files', file, relativeName);
      });

      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${BASE_URL}/upload/files`, true);
      const token = this.getToken();
      if (token) {
        xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      }

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && onProgress) {
          const pct = Math.round((event.loaded / event.total) * 100);
          onProgress(pct);
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const parsed = JSON.parse(xhr.responseText);
            window.dispatchEvent(new Event('sfc-storage-updated'));
            resolve(parsed);
          } catch {
            resolve({});
          }
        } else {
          let errorMsg = 'File upload failed';
          try {
            const errJson = JSON.parse(xhr.responseText);
            errorMsg = errJson.detail || errJson.message || errorMsg;
          } catch {
            errorMsg = xhr.statusText || errorMsg;
          }
          reject(new Error(errorMsg));
        }
      };

      xhr.onerror = () => reject(new Error('Network error during file upload'));
      xhr.send(formData);
    });
  }

  static async clearAllStorage() {
    const res = await this.request<any>('/storage/clear-data', { method: 'POST' });
    window.dispatchEvent(new Event('sfc-storage-updated'));
    return res;
  }
}
