import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

const connectionString =
  process.env.DATABASE_URL ||
  'postgres://trading_user:trading_password@localhost:5432/mao_mandarin';

// Postgres query client
export const client = postgres(connectionString, {
  max: process.env.DB_MAX_CONNECTIONS ? parseInt(process.env.DB_MAX_CONNECTIONS, 10) : 10,
  idle_timeout: 20,
  connect_timeout: 1,
});

// Drizzle ORM instance
export const db = drizzle(client, { schema });

let dbHealthy = false;
let lastCheckTime = 0;

export async function isDbHealthy(): Promise<boolean> {
  const now = Date.now();
  if (now - lastCheckTime < 5000) {
    return dbHealthy;
  }
  lastCheckTime = now;
  try {
    const probe = new Promise<boolean>((resolve) => {
      client`SELECT 1`
        .then(() => resolve(true))
        .catch(() => resolve(false));
      setTimeout(() => resolve(false), 200);
    });
    dbHealthy = await probe;
  } catch {
    dbHealthy = false;
  }
  return dbHealthy;
}

export * from './schema';
