import crypto from 'crypto';
import { neon } from '@neondatabase/serverless';
import { Complaint, FilterOptions, IssueStatus } from '@cityfix/types';
import { readJsonDb, resolveDatabaseFile, writeJsonDb } from './jsonFileDb';

interface ProblemsDatabaseSchema {
  complaints: Complaint[];
  updated_at: string;
}

const PROBLEMS_DB_FILE = resolveDatabaseFile('problems-db.json');

let schemaReadyPromise: Promise<void> | null = null;

function getProblemsDbConnectionString(): string | null {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
  return url.trim() ? url.trim() : null;
}

function getSqlClient() {
  const connStr = getProblemsDbConnectionString();
  if (!connStr) return null;
  return neon(connStr);
}

async function ensureProblemsTable() {
  const sql = getSqlClient();
  if (!sql) return null;
  if (!schemaReadyPromise) {
    schemaReadyPromise = sql`
      CREATE TABLE IF NOT EXISTS cityfix_problems (
        id TEXT PRIMARY KEY,
        tracking_id TEXT UNIQUE NOT NULL,
        payload JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `.then(() => undefined).catch(err => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  await schemaReadyPromise;
  return sql;
}

function parseComplaintRow(rawPayload: unknown): Complaint {
  if (typeof rawPayload === 'string') {
    return JSON.parse(rawPayload) as Complaint;
  }
  return rawPayload as Complaint;
}

function emptyProblemsDb(): ProblemsDatabaseSchema {
  return {
    complaints: [],
    updated_at: new Date().toISOString(),
  };
}

function readLocalProblems(): ProblemsDatabaseSchema {
  const parsed = readJsonDb<ProblemsDatabaseSchema>(PROBLEMS_DB_FILE, emptyProblemsDb);
  return {
    complaints: Array.isArray(parsed.complaints) ? parsed.complaints : [],
    updated_at: parsed.updated_at || new Date().toISOString(),
  };
}

function writeLocalProblems(data: ProblemsDatabaseSchema): void {
  writeJsonDb<ProblemsDatabaseSchema>(PROBLEMS_DB_FILE, {
    complaints: data.complaints,
    updated_at: new Date().toISOString(),
  });
}

function filterComplaintsList(list: Complaint[], filter?: FilterOptions): Complaint[] {
  if (!filter) return list;

  return list.filter(item => {
    if (filter.category && filter.category !== 'all' && item.category !== filter.category) return false;
    if (filter.severity && filter.severity !== 'all' && item.severity !== filter.severity) return false;
    if (filter.status && filter.status !== 'all' && item.status !== filter.status) return false;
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

function buildComplaintRecord(data: Partial<Complaint>): Complaint {
  const now = new Date().toISOString();
  const id = data.id || `cf-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
  const trackingId =
    data.tracking_id || `CFX-${Date.now().toString(36).toUpperCase()}`;

  return {
    id,
    tracking_id: trackingId,
    user_id: data.user_id || 'usr-citizen',
    user_name: data.user_name || 'Citizen Reporter',
    user_avatar: data.user_avatar,
    title: (data.title || 'Pinned Civic Problem').trim(),
    description: (data.description || 'Citizen issue pinned directly on interactive map.').trim(),
    category: data.category || 'pothole',
    severity: data.severity || 'high',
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
    securityCriteria: data.securityCriteria,
    status: data.status || 'submitted',
    location: data.location || {
      lat: 28.6139,
      lng: 77.2090,
      address: 'Pinned Map Coordinate',
    },
    image_urls: Array.isArray(data.image_urls) ? data.image_urls : [],
    ai_analysis: data.ai_analysis,
    department_name: data.department_name || 'Municipal Field Response',
    upvotes: typeof data.upvotes === 'number' ? data.upvotes : 1,
    upvoted_by: Array.isArray(data.upvoted_by) ? data.upvoted_by : ['usr-citizen'],
    created_at: data.created_at || now,
    updated_at: now,
  };
}

export async function getDbComplaints(filter?: FilterOptions): Promise<Complaint[]> {
  const sql = await ensureProblemsTable();
  if (sql) {
    const rows = await sql`
      SELECT payload
      FROM cityfix_problems
      ORDER BY created_at DESC
    `;
    const list = rows.map((r: Record<string, unknown>) => parseComplaintRow(r.payload));
    return filterComplaintsList(list, filter);
  }

  return filterComplaintsList(readLocalProblems().complaints, filter);
}

export async function getDbComplaintById(id: string): Promise<Complaint | null> {
  const sql = await ensureProblemsTable();
  if (sql) {
    const rows = await sql`
      SELECT payload
      FROM cityfix_problems
      WHERE id = ${id} OR tracking_id = ${id}
      LIMIT 1
    `;
    if (rows.length === 0) return null;
    return parseComplaintRow(rows[0].payload);
  }

  const db = readLocalProblems();
  return db.complaints.find(c => c.id === id || c.tracking_id === id) || null;
}

export async function createDbComplaint(data: Partial<Complaint>): Promise<Complaint> {
  const complaint = buildComplaintRecord(data);
  const sql = await ensureProblemsTable();
  if (sql) {
    await sql`
      INSERT INTO cityfix_problems (id, tracking_id, payload, created_at, updated_at)
      VALUES (
        ${complaint.id},
        ${complaint.tracking_id},
        ${JSON.stringify(complaint)}::jsonb,
        ${complaint.created_at}::timestamptz,
        ${complaint.updated_at}::timestamptz
      )
      ON CONFLICT (id) DO UPDATE SET
        payload = EXCLUDED.payload,
        updated_at = EXCLUDED.updated_at
    `;
    return complaint;
  }

  const db = readLocalProblems();
  db.complaints.unshift(complaint);
  writeLocalProblems(db);
  return complaint;
}

export async function deleteDbComplaint(id: string): Promise<boolean> {
  const sql = await ensureProblemsTable();
  if (sql) {
    const deleted = await sql`
      DELETE FROM cityfix_problems
      WHERE id = ${id} OR tracking_id = ${id}
      RETURNING id
    `;
    return deleted.length > 0;
  }

  const db = readLocalProblems();
  const prevLen = db.complaints.length;
  db.complaints = db.complaints.filter(c => c.id !== id && c.tracking_id !== id);
  if (db.complaints.length < prevLen) {
    writeLocalProblems(db);
    return true;
  }
  return false;
}

export async function updateDbComplaintStatus(
  id: string,
  status: IssueStatus,
  resolutionNotes?: string,
  resolutionImages?: string[]
): Promise<Complaint> {
  const sql = await ensureProblemsTable();
  if (sql) {
    const existing = await getDbComplaintById(id);
    if (!existing) throw new Error('Complaint not found');

    const now = new Date().toISOString();
    existing.status = status;
    existing.updated_at = now;
    if (status === 'resolved') {
      existing.resolved_at = now;
      if (resolutionNotes) existing.resolution_notes = resolutionNotes;
      if (resolutionImages) existing.resolution_images = resolutionImages;
    }

    await sql`
      UPDATE cityfix_problems
      SET payload = ${JSON.stringify(existing)}::jsonb,
          updated_at = ${now}::timestamptz
      WHERE id = ${existing.id}
    `;
    return existing;
  }

  const db = readLocalProblems();
  const complaint = db.complaints.find(c => c.id === id || c.tracking_id === id);
  if (!complaint) throw new Error('Complaint not found');
  complaint.status = status;
  complaint.updated_at = new Date().toISOString();
  if (status === 'resolved') {
    complaint.resolved_at = new Date().toISOString();
    if (resolutionNotes) complaint.resolution_notes = resolutionNotes;
    if (resolutionImages) complaint.resolution_images = resolutionImages;
  }
  writeLocalProblems(db);
  return complaint;
}

export async function upvoteDbComplaint(
  id: string,
  userId: string = 'usr-citizen'
): Promise<Complaint> {
  const sql = await ensureProblemsTable();
  if (sql) {
    const existing = await getDbComplaintById(id);
    if (!existing) throw new Error('Complaint not found');

    const now = new Date().toISOString();
    existing.upvotes = (existing.upvotes || 0) + 1;
    if (!existing.upvoted_by) existing.upvoted_by = [];
    existing.upvoted_by.push(userId);
    existing.updated_at = now;

    await sql`
      UPDATE cityfix_problems
      SET payload = ${JSON.stringify(existing)}::jsonb,
          updated_at = ${now}::timestamptz
      WHERE id = ${existing.id}
    `;
    return existing;
  }

  const db = readLocalProblems();
  const complaint = db.complaints.find(c => c.id === id || c.tracking_id === id);
  if (!complaint) throw new Error('Complaint not found');
  complaint.upvotes = (complaint.upvotes || 0) + 1;
  if (!complaint.upvoted_by) complaint.upvoted_by = [];
  complaint.upvoted_by.push(userId);
  complaint.updated_at = new Date().toISOString();
  writeLocalProblems(db);
  return complaint;
}

export async function clearAllDbComplaints(): Promise<void> {
  const sql = await ensureProblemsTable();
  if (sql) {
    await sql`DELETE FROM cityfix_problems`;
    return;
  }

  writeLocalProblems(emptyProblemsDb());
}
