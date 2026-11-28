import fs from 'fs';
import path from 'path';
import os from 'os';

/**
 * Resolves a database file path inside the repository `database/` directory
 * (or falls back cleanly when executed in a different working directory).
 */
export function resolveDatabaseFile(fileName: string): string {
  const cwd = process.cwd();
  const candidates = [
    path.join(cwd, 'database'),
    path.join(cwd, '..', '..', 'database'),
    path.join(cwd, '..', 'database'),
  ];

  for (const dir of candidates) {
    if (fs.existsSync(dir)) {
      return path.join(dir, fileName);
    }
  }

  const fallbackDir = path.join(cwd, '.data');
  try {
    fs.mkdirSync(fallbackDir, { recursive: true });
    return path.join(fallbackDir, fileName);
  } catch {
    return path.join(os.tmpdir(), fileName);
  }
}

/**
 * Reads JSON data from a database file, creating it with `initialFactory` if absent.
 */
export function readJsonDb<T>(filePath: string, initialFactory: () => T): T {
  try {
    if (!fs.existsSync(filePath)) {
      const initial = initialFactory();
      writeJsonDb(filePath, initial);
      return initial;
    }
    const raw = fs.readFileSync(filePath, 'utf-8');
    if (!raw.trim()) {
      const initial = initialFactory();
      writeJsonDb(filePath, initial);
      return initial;
    }
    return JSON.parse(raw) as T;
  } catch {
    return initialFactory();
  }
}

/**
 * Atomically writes JSON data to disk using temp-file + rename.
 */
export function writeJsonDb<T>(filePath: string, data: T): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmpFile = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpFile, filePath);
}
