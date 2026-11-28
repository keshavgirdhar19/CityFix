import {
  AIAnalysisResult,
  AnalyticsData,
  CommunityInitiative,
  Complaint,
  FilterOptions,
  IssueStatus,
  SyncQueueItem,
  UserProfile,
} from '@cityfix/types';
import { runRuleBasedAIAnalysis } from '@cityfix/shared';

const SERVER_URL_STORAGE_KEY = 'cityfix_server_url_v2';
const DEFAULT_DESKTOP_SERVER = 'https://cityfix-civic.vercel.app/api';
const DEFAULT_LAN_SERVER = 'http://127.0.0.1:3000/api';

const SEED_INITIATIVES: CommunityInitiative[] = [
  {
    id: 'init-1',
    title: 'City Riverbank Cleanliness & Plastic-Free Drive',
    description:
      'Join civic volunteers, environmentalists, and municipal teams to clean river floodplains and plant native reeds.',
    category: 'Cleanliness Drive',
    location_name: 'Community Waterfront Park',
    event_date: new Date(Date.now() + 3 * 86400 * 1000).toISOString(),
    target_volunteers: 50,
    registered_volunteers: 38,
    status: 'upcoming',
    organizer_id: 'usr-1',
    organizer_name: 'Green Youth Coalition',
    points_reward: 150,
    image_url: 'https://images.unsplash.com/photo-1618477461853-cf6ed80faba5?w=800',
    created_at: new Date(Date.now() - 5 * 86400 * 1000).toISOString(),
  },
  {
    id: 'init-2',
    title: 'Pedestrian Ramp & Tactile Paving Audit',
    description:
      'Volunteer mapping drive to document inaccessible footpaths and broken tactile paving across commercial hubs.',
    category: 'Accessibility Audit',
    location_name: 'Central Business Corridors',
    event_date: new Date(Date.now() + 6 * 86400 * 1000).toISOString(),
    target_volunteers: 30,
    registered_volunteers: 24,
    status: 'upcoming',
    organizer_id: 'usr-admin',
    organizer_name: 'CityFix Civic Action Cell',
    points_reward: 120,
    image_url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=800',
    created_at: new Date(Date.now() - 3 * 86400 * 1000).toISOString(),
  },
];

export class CityFixApiClient {
  private baseUrl: string;
  private authToken: string | null = null;
  private localComplaints: Complaint[] = [];
  private localInitiatives: CommunityInitiative[] = [...SEED_INITIATIVES];
  private currentUser: UserProfile = {
    id: 'usr-citizen-guest',
    username: 'guest_citizen',
    email: 'guest@cityfix.org',
    role: 'citizen',
    points: 0,
    badges: [],
    created_at: new Date().toISOString(),
  };

  constructor(baseUrl?: string) {
    if (baseUrl) {
      this.baseUrl = baseUrl;
    } else if (
      typeof window !== 'undefined' &&
      window.location?.origin &&
      !window.location.origin.startsWith('file://')
    ) {
      this.baseUrl = `${window.location.origin}/api`;
    } else {
      let savedUrl = DEFAULT_DESKTOP_SERVER;
      if (typeof window !== 'undefined' && window.localStorage) {
        const stored = window.localStorage.getItem(SERVER_URL_STORAGE_KEY);
        if (stored && stored.trim().startsWith('http')) {
          savedUrl = stored.trim().replace(/\/+$/, '');
        }
      }
      this.baseUrl = savedUrl;
    }
  }

  getServerUrl(): string {
    return this.baseUrl;
  }

  setServerUrl(url: string): void {
    const cleaned = url.trim().replace(/\/+$/, '');
    if (!cleaned) return;
    this.baseUrl = cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`;
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(SERVER_URL_STORAGE_KEY, this.baseUrl);
    }
  }

  private async fetchWithServerFallback(
    path: string,
    init?: RequestInit
  ): Promise<Response> {
    try {
      const res = await fetch(`${this.baseUrl}${path}`, init);
      return res;
    } catch (err) {
      if (
        typeof window !== 'undefined' &&
        window.location?.origin?.startsWith('file://') &&
        this.baseUrl !== DEFAULT_LAN_SERVER
      ) {
        const lanRes = await fetch(`${DEFAULT_LAN_SERVER}${path}`, init);
        if (lanRes.ok) {
          this.baseUrl = DEFAULT_LAN_SERVER;
        }
        return lanRes;
      }
      throw err;
    }
  }

  // --- CITIZEN SIGN UP & LOGIN (SEPARATE AUTH DATABASE ON SERVER) ---
  async signupCitizen(input: {
    email: string;
    username: string;
    password: string;
  }): Promise<UserProfile> {
    const res = await this.fetchWithServerFallback('/auth/signup', {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(input),
      cache: 'no-store',
    });
    const json = await res.json();
    if (!res.ok || !json.success || !json.user) {
      throw new Error(json?.error || 'Sign up failed on central Auth server.');
    }
    this.setCurrentUserProfile(json.user);
    return this.currentUser;
  }

  async loginCitizen(usernameOrEmail: string, password: string): Promise<UserProfile> {
    const res = await this.fetchWithServerFallback('/auth/login', {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({
        username: usernameOrEmail,
        email: usernameOrEmail,
        password,
      }),
      cache: 'no-store',
    });
    const json = await res.json();
    if (!res.ok || !json.success || !json.user) {
      throw new Error(json?.error || 'Invalid username/email or password.');
    }
    this.setCurrentUserProfile(json.user);
    return this.currentUser;
  }

  async deleteComplaint(id: string): Promise<boolean> {
    const res = await this.fetchWithServerFallback(
      `/complaints/${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
        headers: this.getHeaders(),
        cache: 'no-store',
      }
    );
    if (!res.ok) {
      throw new Error('Failed to remove problem from central server database.');
    }
    this.localComplaints = this.localComplaints.filter(
      c => c.id !== id && c.tracking_id !== id
    );
    return true;
  }

  async clearAllComplaints(): Promise<void> {
    await this.fetchWithServerFallback('/complaints/clear', {
      method: 'POST',
      headers: this.getHeaders(),
      cache: 'no-store',
    });
    this.localComplaints = [];
  }

  setToken(token: string | null) {
    this.authToken = token;
  }

  getCurrentUser(): UserProfile {
    return this.currentUser;
  }

  setCurrentUserProfile(profile: Partial<UserProfile>) {
    this.currentUser = {
      ...this.currentUser,
      ...profile,
    };
  }

  setCurrentUserRole(role: 'citizen' | 'admin' | 'officer') {
    this.currentUser = {
      ...this.currentUser,
      role,
      username:
        role === 'admin'
          ? 'admin'
          : this.currentUser.username || 'guest_citizen',
      email:
        role === 'admin'
          ? 'admin@cityfix.gov.in'
          : this.currentUser.email || 'guest@cityfix.org',
    };
  }

  // --- COMPLAINTS (SINGLE SHARED SERVER DATABASE) ---
  getDirectComplaints(filter?: FilterOptions): Complaint[] {
    return this.filterComplaints(this.localComplaints, filter);
  }

  async getComplaints(filter?: FilterOptions): Promise<Complaint[]> {
    if (typeof window === 'undefined') {
      return this.filterComplaints(this.localComplaints, filter);
    }

    try {
      const res = await this.fetchWithServerFallback('/complaints', {
        headers: this.getHeaders(),
        cache: 'no-store',
      });
      if (res.ok) {
        const json = await res.json();
        const serverList = Array.isArray(json.data)
          ? json.data
          : Array.isArray(json)
          ? json
          : [];
        this.localComplaints = serverList;
        return this.filterComplaints(serverList, filter);
      }
    } catch (err) {
      console.warn('Could not reach shared server database:', err);
    }
    return this.filterComplaints(this.localComplaints, filter);
  }

  async getComplaintById(id: string): Promise<Complaint | null> {
    if (typeof window !== 'undefined') {
      try {
        const res = await this.fetchWithServerFallback(
          `/complaints/${encodeURIComponent(id)}`,
          {
            headers: this.getHeaders(),
            cache: 'no-store',
          }
        );
        if (res.ok) {
          const json = await res.json();
          return json.data || json;
        }
      } catch {}
    }
    return (
      this.localComplaints.find(c => c.id === id || c.tracking_id === id) || null
    );
  }

  async createComplaint(data: Partial<Complaint>): Promise<Complaint> {
    const newComplaint: Complaint = {
      id: `cf-${Date.now()}`,
      tracking_id: `CFX-${Date.now().toString(36).toUpperCase()}`,
      user_id: this.currentUser.id,
      user_name: this.currentUser.username || 'guest_citizen',
      user_avatar: this.currentUser.avatar_url,
      title: data.title || 'Pinned Civic Issue',
      description: data.description || '',
      category: data.category || 'pothole',
      severity: data.severity || 'medium',
      importance:
        data.importance ||
        (data.severity === 'critical'
          ? 'critical'
          : data.severity === 'high'
          ? 'high'
          : 'medium'),
      importanceScore:
        data.importanceScore ||
        (data.severity === 'critical'
          ? 95
          : data.severity === 'high'
          ? 75
          : data.severity === 'medium'
          ? 50
          : 25),
      securityCriteria: data.securityCriteria || {
        cctvCoverage: data.category === 'cctv' ? 'cctv_requested' : 'none',
        policePresence: data.category === 'police' ? 'patrol_requested' : 'regular_patrol',
        theftRisk: data.category === 'theft' ? 'high_theft_hotspot' : 'safe_zone',
      },
      status: 'submitted',
      location: data.location || {
        lat: 28.6139,
        lng: 77.209,
        address: 'Pinned Map Coordinate',
      },
      image_urls: data.image_urls || [],
      ai_analysis: data.ai_analysis,
      upvotes: 1,
      upvoted_by: [this.currentUser.id],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      ...data,
    };

    const res = await this.fetchWithServerFallback('/complaints', {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(newComplaint),
      cache: 'no-store',
    });
    if (!res.ok) {
      throw new Error('Could not save problem to shared server database. Ensure server is running.');
    }
    const json = await res.json();
    const saved = json.data || json;
    this.localComplaints.unshift(saved);
    this.currentUser.points += 50;
    return saved;
  }

  async updateComplaintStatus(
    id: string,
    status: IssueStatus,
    resolutionNotes?: string,
    resolutionImages?: string[]
  ): Promise<Complaint> {
    const res = await this.fetchWithServerFallback(
      `/complaints/${encodeURIComponent(id)}/status`,
      {
        method: 'PATCH',
        headers: this.getHeaders(),
        body: JSON.stringify({ status, resolutionNotes, resolutionImages }),
        cache: 'no-store',
      }
    );
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json?.error || 'Failed to update complaint status on server.');
    }
    const updated = json.data || json;
    this.localComplaints = this.localComplaints.map(c =>
      c.id === id ? updated : c
    );
    return updated;
  }

  async upvoteComplaint(id: string): Promise<Complaint> {
    const res = await this.fetchWithServerFallback(
      `/complaints/${encodeURIComponent(id)}/upvote`,
      {
        method: 'POST',
        headers: this.getHeaders(),
        cache: 'no-store',
      }
    );
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json?.error || 'Failed to upvote complaint on server.');
    }
    const updated = json.data || json;
    this.localComplaints = this.localComplaints.map(c =>
      c.id === id ? updated : c
    );
    return updated;
  }

  // --- AI MULTIMODAL SERVICE ---
  async analyzeImageWithAI(imagePayload: {
    base64?: string;
    textHint?: string;
    fileName?: string;
  }): Promise<AIAnalysisResult> {
    try {
      const res = await this.fetchWithServerFallback('/ai/analyze', {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(imagePayload),
      });
      if (res.ok) {
        const json = await res.json();
        return json.result;
      }
    } catch {}

    return runRuleBasedAIAnalysis(imagePayload.textHint || 'pothole road crack', {
      name: imagePayload.fileName,
    });
  }

  // --- INITIATIVES ---
  async getInitiatives(): Promise<CommunityInitiative[]> {
    return this.localInitiatives;
  }

  async registerForInitiative(initiativeId: string): Promise<boolean> {
    const init = this.localInitiatives.find(i => i.id === initiativeId);
    if (init) {
      init.registered_volunteers += 1;
      this.currentUser.points += init.points_reward || 150;
      return true;
    }
    return false;
  }

  // --- ANALYTICS ---
  async getAnalytics(): Promise<AnalyticsData> {
    if (typeof window !== 'undefined') {
      try {
        const res = await this.fetchWithServerFallback('/analytics', {
          headers: this.getHeaders(),
          cache: 'no-store',
        });
        if (res.ok) {
          const json = await res.json();
          if (json.data) return json.data;
        }
      } catch {}
    }

    const total = this.localComplaints.length;
    const pending = this.localComplaints.filter(c => c.status === 'submitted').length;
    const in_progress = this.localComplaints.filter(
      c => c.status === 'in_progress' || c.status === 'verified'
    ).length;
    const resolved = this.localComplaints.filter(c => c.status === 'resolved').length;

    const catBreakdown: any = {};
    const sevBreakdown: any = { low: 0, medium: 0, high: 0, critical: 0 };
    this.localComplaints.forEach(c => {
      catBreakdown[c.category] = (catBreakdown[c.category] || 0) + 1;
      sevBreakdown[c.severity] = (sevBreakdown[c.severity] || 0) + 1;
    });

    return {
      total_complaints: total,
      pending_complaints: pending,
      in_progress_complaints: in_progress,
      resolved_complaints: resolved,
      avg_resolution_days: total > 0 ? 1.5 : 0,
      category_breakdown: catBreakdown,
      severity_breakdown: sevBreakdown,
      monthly_trends: [{ month: 'Current', reported: total, resolved }],
      hourly_activity: [{ hour: 'Now', count: total }],
    };
  }

  // --- SYNC ENGINE ---
  async syncPendingQueue(
    items: SyncQueueItem[]
  ): Promise<{ synced: number; failed: number }> {
    let synced = 0;
    let failed = 0;
    for (const item of items) {
      try {
        if (item.action === 'create') {
          await this.createComplaint(item.payload);
        } else if (item.action === 'update_status') {
          await this.updateComplaintStatus(
            item.payload.id,
            item.payload.status,
            item.payload.resolutionNotes,
            item.payload.resolutionImages
          );
        } else if (item.action === 'upvote') {
          await this.upvoteComplaint(item.payload.id);
        }
        item.status = 'synced';
        synced++;
      } catch {
        item.retry_count++;
        item.status = 'failed';
        failed++;
      }
    }
    return { synced, failed };
  }

  private filterComplaints(list: Complaint[], filter?: FilterOptions): Complaint[] {
    if (!filter) return list;
    return list.filter(item => {
      if (filter.category && filter.category !== 'all' && item.category !== filter.category)
        return false;
      if (filter.severity && filter.severity !== 'all' && item.severity !== filter.severity)
        return false;
      if (filter.status && filter.status !== 'all' && item.status !== filter.status)
        return false;
      if (filter.searchQuery) {
        const q = filter.searchQuery.toLowerCase();
        const matches =
          item.title.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.tracking_id.toLowerCase().includes(q) ||
          (item.location?.address || '').toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }

  private getHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (this.authToken) {
      headers['Authorization'] = `Bearer ${this.authToken}`;
    }
    return headers;
  }
}

export const apiClient = new CityFixApiClient();
