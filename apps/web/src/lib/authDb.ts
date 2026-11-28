import crypto from 'crypto';
import { Redis } from '@upstash/redis';
import { readJsonDb, resolveDatabaseFile, writeJsonDb } from './jsonFileDb';

export interface AuthAccountRecord {
  id: string;
  username: string;
  email: string;
  password_hash: string;
  role: 'citizen';
  points: number;
  badges: string[];
  created_at: string;
}

interface AuthDatabaseSchema {
  users: AuthAccountRecord[];
  updated_at: string;
}

const AUTH_DB_FILE = resolveDatabaseFile('auth-users-db.json');
const KEY_USERS = 'cityfix:auth:users';
const KEY_BY_USERNAME = 'cityfix:auth:by_username';
const KEY_BY_EMAIL = 'cityfix:auth:by_email';

let _authRedis: Redis | null = null;

function getAuthRedis(): Redis | null {
  const url =
    process.env.AUTH_KV_REST_API_URL ||
    process.env.AUTH_UPSTASH_REDIS_REST_URL ||
    '';
  const token =
    process.env.AUTH_KV_REST_API_TOKEN ||
    process.env.AUTH_UPSTASH_REDIS_REST_TOKEN ||
    '';
  if (!url.trim() || !token.trim()) return null;

  if (!_authRedis) {
    _authRedis = new Redis({ url: url.trim(), token: token.trim() });
  }
  return _authRedis;
}

function parseUserRecord(raw: unknown): AuthAccountRecord | null {
  if (!raw) return null;
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as AuthAccountRecord;
    } catch {
      return null;
    }
  }
  return raw as AuthAccountRecord;
}

function emptyAuthDb(): AuthDatabaseSchema {
  return {
    users: [],
    updated_at: new Date().toISOString(),
  };
}

function readLocalAuthDb(): AuthDatabaseSchema {
  const parsed = readJsonDb<AuthDatabaseSchema>(AUTH_DB_FILE, emptyAuthDb);
  return {
    users: Array.isArray(parsed.users) ? parsed.users : [],
    updated_at: parsed.updated_at || new Date().toISOString(),
  };
}

function writeLocalAuthDb(data: AuthDatabaseSchema): void {
  writeJsonDb<AuthDatabaseSchema>(AUTH_DB_FILE, {
    users: data.users,
    updated_at: new Date().toISOString(),
  });
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

/**
 * Registers a citizen account (email, username, password) in the dedicated Auth DB.
 */
export async function createDbUser(input: {
  email: string;
  username: string;
  password: string;
}): Promise<AuthAccountRecord> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const normalizedUsername = input.username.trim().toLowerCase();

  const newUser: AuthAccountRecord = {
    id: `usr-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    username: normalizedUsername,
    email: normalizedEmail,
    password_hash: hashPassword(input.password),
    role: 'citizen',
    points: 50,
    badges: ['first_responder'],
    created_at: new Date().toISOString(),
  };

  const redis = getAuthRedis();
  if (redis) {
    const [existingByEmail, existingByUsername] = await Promise.all([
      redis.hget<string>(KEY_BY_EMAIL, normalizedEmail),
      redis.hget<string>(KEY_BY_USERNAME, normalizedUsername),
    ]);
    if (existingByEmail || existingByUsername) {
      throw new Error('An account with this Username or Email already exists.');
    }

    await redis.hset(KEY_USERS, { [newUser.id]: JSON.stringify(newUser) });
    await Promise.all([
      redis.hset(KEY_BY_USERNAME, { [normalizedUsername]: newUser.id }),
      redis.hset(KEY_BY_EMAIL, { [normalizedEmail]: newUser.id }),
    ]);
    return newUser;
  }

  const db = readLocalAuthDb();
  const duplicate = db.users.find(
    u =>
      u.email.toLowerCase() === normalizedEmail ||
      u.username.toLowerCase() === normalizedUsername
  );
  if (duplicate) {
    throw new Error('An account with this Username or Email already exists.');
  }

  db.users.push(newUser);
  writeLocalAuthDb(db);
  return newUser;
}

/**
 * Authenticates a citizen by Username or Email against the dedicated Auth DB.
 */
export async function authenticateDbUser(
  usernameOrEmail: string,
  password: string
): Promise<AuthAccountRecord | null> {
  const key = usernameOrEmail.trim().toLowerCase();

  const redis = getAuthRedis();
  if (redis) {
    const [idByUsername, idByEmail] = await Promise.all([
      redis.hget<string>(KEY_BY_USERNAME, key),
      redis.hget<string>(KEY_BY_EMAIL, key),
    ]);
    const userId = idByUsername || idByEmail;
    if (!userId) return null;

    const user = await findDbUserById(userId);
    if (!user) return null;
    if (!verifyPassword(password, user.password_hash)) return null;
    return user;
  }

  const db = readLocalAuthDb();
  const user = db.users.find(
    u => u.email.toLowerCase() === key || u.username.toLowerCase() === key
  );
  if (!user) return null;
  if (!verifyPassword(password, user.password_hash)) return null;
  return user;
}

export async function findDbUserById(id: string): Promise<AuthAccountRecord | null> {
  const redis = getAuthRedis();
  if (redis) {
    const raw = await redis.hget<unknown>(KEY_USERS, id);
    return parseUserRecord(raw);
  }

  const db = readLocalAuthDb();
  return db.users.find(u => u.id === id) || null;
}

export async function getAllDbUsers(): Promise<AuthAccountRecord[]> {
  const redis = getAuthRedis();
  if (redis) {
    const map = await redis.hgetall<Record<string, unknown>>(KEY_USERS);
    if (!map) return [];
    return Object.values(map)
      .map(parseUserRecord)
      .filter((u): u is AuthAccountRecord => Boolean(u));
  }

  return readLocalAuthDb().users;
}
