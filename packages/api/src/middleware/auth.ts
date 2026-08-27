import { Elysia } from 'elysia';
import * as jose from 'jose';
import { db, users, isDbHealthy } from '../db';
import { eq } from 'drizzle-orm';
import type { User } from '@mao/shared';

const JWT_SECRET_STRING = process.env.JWT_SECRET || 'mao-mandarin-super-secret-jwt-key-2026';
const JWT_SECRET = new TextEncoder().encode(JWT_SECRET_STRING);

export interface AuthSessionPayload {
  userId: string;
  email: string;
}

/**
 * Sign a new session JWT token
 */
export async function signSessionToken(payload: AuthSessionPayload): Promise<string> {
  return await new jose.SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(JWT_SECRET);
}

/**
 * Verify and decode session token
 */
export async function verifySessionToken(token: string): Promise<AuthSessionPayload | null> {
  try {
    const { payload } = await jose.jwtVerify(token, JWT_SECRET);
    return {
      userId: payload.userId as string,
      email: payload.email as string,
    };
  } catch {
    return null;
  }
}

export const MEMORY_GUEST_USER: User = {
  id: '00000000-0000-0000-0000-000000000001',
  email: 'guest@mao.local',
  name: 'Guest Learner',
  avatar_url: null,
  oauth_provider: 'guest',
  oauth_id: 'guest_default',
  preferred_language: 'en',
  tts_provider: 'edge_tts',
  daily_new_cards_limit: 20,
  daily_review_limit: 100,
  timezone: 'UTC',
  has_custom_llm: false,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

/**
 * Get or create the default guest user
 */
export async function getDefaultGuestUser(): Promise<User> {
  const guestEmail = 'guest@mao.local';
  if (!(await isDbHealthy())) {
    return MEMORY_GUEST_USER;
  }
  try {
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.email, guestEmail))
      .limit(1);

    if (existing.length > 0) {
      return formatUserRecord(existing[0]);
    }

    const [newUser] = await db
      .insert(users)
      .values({
        email: guestEmail,
        name: 'Guest Learner',
        oauth_provider: 'guest',
        oauth_id: 'guest_default',
        preferred_language: 'en',
        tts_provider: 'edge_tts',
      })
      .returning();

    return formatUserRecord(newUser);
  } catch (err) {
    return MEMORY_GUEST_USER;
  }
}

export function formatUserRecord(record: any): User {
  return {
    id: record.id,
    email: record.email,
    name: record.name,
    avatar_url: record.avatar_url,
    oauth_provider: record.oauth_provider,
    oauth_id: record.oauth_id,
    preferred_language: record.preferred_language,
    tts_provider: record.tts_provider,
    daily_new_cards_limit: record.daily_new_cards_limit,
    daily_review_limit: record.daily_review_limit,
    timezone: record.timezone,
    has_custom_llm: record.has_custom_llm,
    created_at: record.created_at ? new Date(record.created_at).toISOString() : new Date().toISOString(),
    updated_at: record.updated_at ? new Date(record.updated_at).toISOString() : new Date().toISOString(),
  };
}

/**
 * Auth Middleware Plugin for Elysia
 */
export const authPlugin = new Elysia({ name: 'auth' })
  .derive({ as: 'global' }, async ({ cookie, headers }) => {
    let token: string | undefined = undefined;

    try {
      if (cookie && cookie.mao_session) {
        const val = cookie.mao_session.value;
        if (typeof val === 'string') {
          token = val;
        }
      }
    } catch {
      // Cookie parsing fallback
    }

    if (!token && headers) {
      const authHeader = headers['authorization'];
      if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.substring(7).trim();
      }

      // Also check standard cookie header
      if (!token && headers['cookie']) {
        const match = headers['cookie'].match(/mao_session=([^;]+)/);
        if (match) {
          token = match[1];
        }
      }
    }

    let currentUser: User | null = null;

    if (token) {
      const decoded = await verifySessionToken(token);
      if (decoded?.userId) {
        if (await isDbHealthy()) {
          try {
            const found = await db
              .select()
              .from(users)
              .where(eq(users.id, decoded.userId))
              .limit(1);

            if (found.length > 0) {
              currentUser = formatUserRecord(found[0]);
            }
          } catch {
            // DB offline fallback
          }
        }
        if (!currentUser) {
          currentUser = {
            ...MEMORY_GUEST_USER,
            id: decoded.userId,
            email: decoded.email,
          };
        }
      }
    }

    return {
      user: currentUser,
    };
  });
