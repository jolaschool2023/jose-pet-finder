import { basename, isAbsolute, resolve } from 'path';

/**
 * Resuelve el directorio de subidas tanto cuando el API se ejecuta desde la
 * raíz del monorepo (Docker) como desde `apps/api` (npm workspace).
 */
export function resolveStorageDir(configured: string): string {
  if (isAbsolute(configured) || /^[A-Za-z]:/.test(configured)) return configured;

  const cwd = process.cwd();
  const runningFromWorkspace = basename(cwd) === 'api' && basename(resolve(cwd, '..')) === 'apps';
  return runningFromWorkspace ? resolve(cwd, '../..', configured) : resolve(cwd, configured);
}
