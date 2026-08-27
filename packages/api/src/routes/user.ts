import { Elysia, t } from 'elysia';
import { db, users } from '../db';
import { eq } from 'drizzle-orm';
import { authPlugin, formatUserRecord, MEMORY_GUEST_USER } from '../middleware/auth';
import { encryptData, decryptData } from '../services/crypto';
import { validateUrlForSSRF, testLLMConnectionService } from '../services/llm';
import type { LLMConfig, User } from '@mao/shared';

// In-memory settings state when database is unreachable
let memoryUserSettings: { user: User; custom_llm_config: Partial<LLMConfig> | null } = {
  user: { ...MEMORY_GUEST_USER },
  custom_llm_config: null,
};

export const userRoutes = new Elysia({ prefix: '/api/user' })
  .use(authPlugin)
  .get('/settings', async ({ user }) => {
    if (!user) {
      return { user: null, custom_llm_config: null };
    }
    try {
      const [dbUser] = await db
        .select()
        .from(users)
        .where(eq(users.id, user.id))
        .limit(1);

      if (!dbUser) {
        return { user: null, custom_llm_config: null };
      }

      let customLLMConfig: Partial<LLMConfig> | null = null;
      if (dbUser.has_custom_llm && dbUser.encrypted_llm_config) {
        try {
          const decrypted = decryptData<LLMConfig>(dbUser.encrypted_llm_config);
          if (decrypted) {
            customLLMConfig = {
              provider: decrypted.provider,
              baseUrl: decrypted.baseUrl,
              model: decrypted.model,
              apiKey: decrypted.apiKey
                ? `${decrypted.apiKey.slice(0, 4)}...${decrypted.apiKey.slice(-4)}`
                : undefined,
            };
          }
        } catch {
          customLLMConfig = null;
        }
      }

      return {
        user: formatUserRecord(dbUser),
        custom_llm_config: customLLMConfig,
      };
    } catch {
      return {
        user: memoryUserSettings.user,
        custom_llm_config: memoryUserSettings.custom_llm_config,
      };
    }
  })
  .put(
    '/settings',
    async ({ user, body, set }) => {
      const {
        preferred_language,
        tts_provider,
        daily_new_cards_limit,
        daily_review_limit,
        timezone,
        name,
        llm_config,
      } = body;

      const updateData: Record<string, any> = {
        updated_at: new Date(),
      };

      if (preferred_language) updateData.preferred_language = preferred_language;
      if (tts_provider) updateData.tts_provider = tts_provider;
      if (daily_new_cards_limit !== undefined)
        updateData.daily_new_cards_limit = Math.max(1, daily_new_cards_limit);
      if (daily_review_limit !== undefined)
        updateData.daily_review_limit = Math.max(1, daily_review_limit);
      if (timezone) updateData.timezone = timezone;
      if (name !== undefined) updateData.name = name;

      let encryptedConfig: string | null = null;

      if (llm_config !== undefined) {
        if (llm_config === null) {
          updateData.has_custom_llm = false;
          updateData.encrypted_llm_config = null;
          memoryUserSettings.custom_llm_config = null;
        } else {
          // SSRF validation
          if (llm_config.baseUrl) {
            const isValid = validateUrlForSSRF(
              llm_config.baseUrl,
              llm_config.provider === 'ollama'
            );
            if (!isValid) {
              set.status = 400;
              return {
                message: 'Invalid or blocked LLM Base URL (SSRF protection).',
              };
            }
          }

          encryptedConfig = encryptData(llm_config);
          updateData.has_custom_llm = true;
          updateData.encrypted_llm_config = encryptedConfig;
          memoryUserSettings.custom_llm_config = {
            provider: llm_config.provider as any,
            baseUrl: llm_config.baseUrl,
            model: llm_config.model,
            apiKey: llm_config.apiKey
              ? `${llm_config.apiKey.slice(0, 4)}...${llm_config.apiKey.slice(-4)}`
              : undefined,
          };
        }
      }

      if (!user) {
        return {
          success: true,
          user: null,
          message: 'Settings updated for local browser session',
        };
      }

      try {
        const [updated] = await db
          .update(users)
          .set(updateData)
          .where(eq(users.id, user.id))
          .returning();

        return {
          success: true,
          user: formatUserRecord(updated),
        };
      } catch {
        // Update in-memory user
        memoryUserSettings.user = {
          ...memoryUserSettings.user,
          ...updateData,
          updated_at: new Date().toISOString(),
        };
        return {
          success: true,
          user: memoryUserSettings.user,
        };
      }
    },
    {
      body: t.Object({
        preferred_language: t.Optional(t.String()),
        tts_provider: t.Optional(t.String()),
        daily_new_cards_limit: t.Optional(t.Number()),
        daily_review_limit: t.Optional(t.Number()),
        timezone: t.Optional(t.String()),
        name: t.Optional(t.String()),
        llm_config: t.Optional(
          t.Nullable(
            t.Object({
              provider: t.String(),
              baseUrl: t.String(),
              apiKey: t.Optional(t.String()),
              model: t.String(),
            })
          )
        ),
      }),
    }
  )
  .post(
    '/test-llm',
    async ({ body }) => {
      const result = await testLLMConnectionService({
        provider: body.provider as any,
        baseUrl: body.baseUrl,
        apiKey: body.apiKey,
        model: body.model,
      });

      return result;
    },
    {
      body: t.Object({
        provider: t.String(),
        baseUrl: t.String(),
        apiKey: t.Optional(t.String()),
        model: t.String(),
      }),
    }
  );
