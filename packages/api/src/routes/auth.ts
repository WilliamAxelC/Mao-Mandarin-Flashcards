import { Elysia, t } from 'elysia';
import { db, users } from '../db';
import { eq } from 'drizzle-orm';
import {
  signSessionToken,
  formatUserRecord,
  getDefaultGuestUser,
  authPlugin,
} from '../middleware/auth';

function getAppBaseUrl(request: Request): string {
  const forwardedProto = request.headers.get('x-forwarded-proto');
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');

  // If request arrived via public proxy/domain (e.g. mao.cuang.dev via Cloudflare Tunnel)
  if (host && forwardedProto) {
    return `${forwardedProto}://${host}`.replace(/\/+$/, '');
  }

  if (process.env.APP_BASE_URL && process.env.APP_BASE_URL.trim() !== '') {
    return process.env.APP_BASE_URL.replace(/\/+$/, '');
  }

  const url = new URL(request.url);
  return `${url.protocol}//${url.host}`;
}

export const authRoutes = new Elysia({ prefix: '/api/auth' })
  .use(authPlugin)
  .get('/me', ({ user }) => {
    return {
      user,
    };
  })
  .post('/guest', async ({ cookie }) => {
    const guestUser = await getDefaultGuestUser();
    const token = await signSessionToken({
      userId: guestUser.id,
      email: guestUser.email,
    });

    cookie['mao_session'].set({
      value: token,
      httpOnly: true,
      path: '/',
      maxAge: 30 * 24 * 60 * 60, // 30 days
      sameSite: 'lax',
    });

    return {
      user: guestUser,
      token,
    };
  })
  // 1. Email + Password Registration
  .post(
    '/register',
    async ({ body, cookie, set }) => {
      const email = body.email.toLowerCase().trim();
      const password = body.password;
      const name = body.name?.trim();
      const preferred_language = body.preferred_language === 'id' ? 'id' : 'en';

      // Validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        set.status = 400;
        return { error: 'Please provide a valid email address.' };
      }

      if (!password || password.length < 6) {
        set.status = 400;
        return { error: 'Password must be at least 6 characters in length.' };
      }

      try {
        let [existingUser] = await db
          .select()
          .from(users)
          .where(eq(users.email, email))
          .limit(1);

        if (existingUser) {
          if (existingUser.password_hash) {
            // Check if entered password matches existing account
            const matches = await Bun.password.verify(password, existingUser.password_hash);
            if (matches) {
              const token = await signSessionToken({
                userId: existingUser.id,
                email: existingUser.email,
              });

              cookie['mao_session'].set({
                value: token,
                httpOnly: true,
                path: '/',
                maxAge: 30 * 24 * 60 * 60,
                sameSite: 'lax',
              });

              return {
                user: formatUserRecord(existingUser),
                token,
              };
            }

            set.status = 409;
            return {
              error: 'An account with this email already exists. Please sign in with your password on the Sign In tab.',
            };
          }

          // User exists without password (e.g. from guest/dev) -> upgrade to full password account
          const password_hash = await Bun.password.hash(password, {
            algorithm: 'bcrypt',
            cost: 10,
          });

          const [updated] = await db
            .update(users)
            .set({
              name: name || existingUser.name || email.split('@')[0],
              password_hash,
              oauth_provider: 'email',
              preferred_language,
              updated_at: new Date(),
            })
            .where(eq(users.id, existingUser.id))
            .returning();

          const formatted = formatUserRecord(updated);
          const token = await signSessionToken({
            userId: formatted.id,
            email: formatted.email,
          });

          cookie['mao_session'].set({
            value: token,
            httpOnly: true,
            path: '/',
            maxAge: 30 * 24 * 60 * 60,
            sameSite: 'lax',
          });

          return {
            user: formatted,
            token,
          };
        }

        // Hash password securely with bcrypt
        const password_hash = await Bun.password.hash(password, {
          algorithm: 'bcrypt',
          cost: 10,
        });

        const [newUser] = await db
          .insert(users)
          .values({
            email,
            name: name || email.split('@')[0],
            password_hash,
            oauth_provider: 'email',
            oauth_id: email,
            preferred_language,
            tts_provider: 'edge_tts',
          })
          .returning();

        const formatted = formatUserRecord(newUser);
        const token = await signSessionToken({
          userId: formatted.id,
          email: formatted.email,
        });

        cookie['mao_session'].set({
          value: token,
          httpOnly: true,
          path: '/',
          maxAge: 30 * 24 * 60 * 60,
          sameSite: 'lax',
        });

        return {
          user: formatted,
          token,
        };
      } catch (err: any) {
        set.status = 500;
        return { error: err.message || 'Registration failed. Please try again.' };
      }
    },
    {
      body: t.Object({
        email: t.String(),
        password: t.String(),
        name: t.Optional(t.String()),
        preferred_language: t.Optional(t.String()),
      }),
    }
  )
  // 2. Email + Password Login
  .post(
    '/login',
    async ({ body, cookie, set }) => {
      const email = body.email.toLowerCase().trim();
      const password = body.password;

      if (!email || !password) {
        set.status = 400;
        return { error: 'Email and password are required.' };
      }

      try {
        let [userRecord] = await db
          .select()
          .from(users)
          .where(eq(users.email, email))
          .limit(1);

        if (!userRecord) {
          set.status = 404;
          return { error: 'No account found with this email. Please click "Create Account" to register.' };
        }

        if (!userRecord.password_hash) {
          // Set password and claim account on first login
          const password_hash = await Bun.password.hash(password, {
            algorithm: 'bcrypt',
            cost: 10,
          });
          const [updated] = await db
            .update(users)
            .set({
              password_hash,
              oauth_provider: 'email',
              updated_at: new Date(),
            })
            .where(eq(users.id, userRecord.id))
            .returning();
          userRecord = updated;
        } else {
          const isPasswordValid = await Bun.password.verify(password, userRecord.password_hash);
          if (!isPasswordValid) {
            set.status = 401;
            return { error: 'Incorrect password for this email. Please try again.' };
          }
        }

        const formatted = formatUserRecord(userRecord);
        const token = await signSessionToken({
          userId: formatted.id,
          email: formatted.email,
        });

        cookie['mao_session'].set({
          value: token,
          httpOnly: true,
          path: '/',
          maxAge: 30 * 24 * 60 * 60,
          sameSite: 'lax',
        });

        return {
          user: formatted,
          token,
        };
      } catch (err: any) {
        set.status = 500;
        return { error: err.message || 'Login failed. Please try again.' };
      }
    },
    {
      body: t.Object({
        email: t.String(),
        password: t.String(),
      }),
    }
  )
  // 3. Dev / Fast Scholar Login (Fallback)
  .post(
    '/dev-login',
    async ({ body, cookie }) => {
      const email = body.email.toLowerCase().trim();
      let formatted: any = null;

      try {
        let [existingUser] = await db
          .select()
          .from(users)
          .where(eq(users.email, email))
          .limit(1);

        if (!existingUser) {
          [existingUser] = await db
            .insert(users)
            .values({
              email,
              name: body.name || email.split('@')[0],
              oauth_provider: 'dev',
              oauth_id: `dev_${Date.now()}`,
              preferred_language: 'en',
              tts_provider: 'edge_tts',
            })
            .returning();
        }

        formatted = formatUserRecord(existingUser);
      } catch {
        formatted = {
          id: `dev_${Date.now()}`,
          email,
          name: body.name || email.split('@')[0],
          preferred_language: 'en',
          tts_provider: 'edge_tts',
          daily_new_cards_limit: 20,
          daily_review_limit: 100,
          has_custom_llm: false,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
      }

      const token = await signSessionToken({
        userId: formatted.id,
        email: formatted.email,
      });

      cookie['mao_session'].set({
        value: token,
        httpOnly: true,
        path: '/',
        maxAge: 30 * 24 * 60 * 60,
        sameSite: 'lax',
      });

      return {
        user: formatted,
        token,
      };
    },
    {
      body: t.Object({
        email: t.String(),
        name: t.Optional(t.String()),
      }),
    }
  )
  // 4. Google OAuth Initiation & Callback
  .get('/google', ({ request }) => {
    const clientId = process.env.GOOGLE_CLIENT_ID || '';
    const baseUrl = getAppBaseUrl(request);
    const redirectUri = `${baseUrl}/api/auth/google/callback`;
    const googleAuthUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${encodeURIComponent(
      redirectUri
    )}&response_type=code&scope=openid%20profile%20email&access_type=offline&prompt=consent`;

    return Response.redirect(googleAuthUrl, 302);
  })
  .get('/google/callback', async ({ query, request, cookie }) => {
    const code = query.code;
    if (!code) {
      return Response.redirect('/?error=missing_oauth_code', 302);
    }

    const clientId = process.env.GOOGLE_CLIENT_ID || '';
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET || '';
    const baseUrl = getAppBaseUrl(request);
    const redirectUri = `${baseUrl}/api/auth/google/callback`;

    try {
      // Exchange code for tokens
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }),
      });

      if (!tokenRes.ok) {
        const errText = await tokenRes.text();
        console.error('Google token exchange error:', errText);
        return Response.redirect('/?error=google_token_exchange_failed', 302);
      }

      const tokenData = (await tokenRes.json()) as any;
      const accessToken = tokenData.access_token;

      // Fetch user profile
      const userRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      if (!userRes.ok) {
        return Response.redirect('/?error=google_userinfo_failed', 302);
      }

      const googleProfile = (await userRes.json()) as any;
      const email = googleProfile.email.toLowerCase();
      const name = googleProfile.name || googleProfile.given_name || email.split('@')[0];
      const avatarUrl = googleProfile.picture || null;
      const googleId = googleProfile.id || `google_${email}`;

      // Upsert user
      let [existingUser] = await db
        .select()
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

      if (existingUser) {
        const [updated] = await db
          .update(users)
          .set({
            name: existingUser.name || name,
            avatar_url: avatarUrl || existingUser.avatar_url,
            oauth_provider: existingUser.oauth_provider === 'guest' ? 'google' : existingUser.oauth_provider,
            oauth_id: googleId,
            updated_at: new Date(),
          })
          .where(eq(users.id, existingUser.id))
          .returning();
        existingUser = updated;
      } else {
        const [inserted] = await db
          .insert(users)
          .values({
            email,
            name,
            avatar_url: avatarUrl,
            oauth_provider: 'google',
            oauth_id: googleId,
            preferred_language: 'en',
            tts_provider: 'edge_tts',
          })
          .returning();
        existingUser = inserted;
      }

      const token = await signSessionToken({
        userId: existingUser.id,
        email: existingUser.email,
      });

      cookie['mao_session'].set({
        value: token,
        httpOnly: true,
        path: '/',
        maxAge: 30 * 24 * 60 * 60,
        sameSite: 'lax',
      });

      // Redirect to home with token param so frontend can sync token into localStorage
      return Response.redirect(`/?auth_token=${encodeURIComponent(token)}`, 302);
    } catch (err) {
      console.error('Google OAuth callback error:', err);
      return Response.redirect('/?error=oauth_internal_error', 302);
    }
  })
  // 5. GitHub OAuth Initiation & Callback
  .get('/github', ({ request }) => {
    const clientId = process.env.GITHUB_CLIENT_ID || '';
    const baseUrl = getAppBaseUrl(request);
    const redirectUri = `${baseUrl}/api/auth/github/callback`;
    const githubAuthUrl = `https://github.com/login/oauth/authorize?client_id=${clientId}&redirect_uri=${encodeURIComponent(
      redirectUri
    )}&scope=user:email`;

    return Response.redirect(githubAuthUrl, 302);
  })
  .get('/github/callback', async ({ query, request, cookie }) => {
    const code = query.code;
    if (!code) {
      return Response.redirect('/?error=missing_oauth_code', 302);
    }

    const clientId = process.env.GITHUB_CLIENT_ID || '';
    const clientSecret = process.env.GITHUB_CLIENT_SECRET || '';
    const baseUrl = getAppBaseUrl(request);
    const redirectUri = `${baseUrl}/api/auth/github/callback`;

    try {
      // Exchange code for token
      const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          client_id: clientId,
          client_secret: clientSecret,
          code,
          redirect_uri: redirectUri,
        }),
      });

      if (!tokenRes.ok) {
        return Response.redirect('/?error=github_token_exchange_failed', 302);
      }

      const tokenData = (await tokenRes.json()) as any;
      const accessToken = tokenData.access_token;
      if (!accessToken) {
        return Response.redirect('/?error=github_token_missing', 302);
      }

      // Fetch user profile
      const userRes = await fetch('https://api.github.com/user', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'User-Agent': 'Mao-Mandarin-Flashcards',
        },
      });

      if (!userRes.ok) {
        return Response.redirect('/?error=github_user_failed', 302);
      }

      const githubUser = (await userRes.json()) as any;
      let email = githubUser.email;

      // If email is private on GitHub, fetch user emails list
      if (!email) {
        try {
          const emailsRes = await fetch('https://api.github.com/user/emails', {
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'User-Agent': 'Mao-Mandarin-Flashcards',
            },
          });
          if (emailsRes.ok) {
            const emails: Array<{ email: string; primary: boolean; verified: boolean }> =
              (await emailsRes.json()) as any;
            const primary = emails.find((e) => e.primary && e.verified) || emails[0];
            if (primary) email = primary.email;
          }
        } catch {
          // ignore
        }
      }

      if (!email) {
        email = `${githubUser.login.toLowerCase()}@users.noreply.github.com`;
      } else {
        email = email.toLowerCase();
      }

      const name = githubUser.name || githubUser.login;
      const avatarUrl = githubUser.avatar_url || null;
      const githubId = String(githubUser.id);

      // Upsert user
      let [existingUser] = await db
        .select()
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

      if (existingUser) {
        const [updated] = await db
          .update(users)
          .set({
            name: existingUser.name || name,
            avatar_url: avatarUrl || existingUser.avatar_url,
            oauth_provider: existingUser.oauth_provider === 'guest' ? 'github' : existingUser.oauth_provider,
            oauth_id: githubId,
            updated_at: new Date(),
          })
          .where(eq(users.id, existingUser.id))
          .returning();
        existingUser = updated;
      } else {
        const [inserted] = await db
          .insert(users)
          .values({
            email,
            name,
            avatar_url: avatarUrl,
            oauth_provider: 'github',
            oauth_id: githubId,
            preferred_language: 'en',
            tts_provider: 'edge_tts',
          })
          .returning();
        existingUser = inserted;
      }

      const token = await signSessionToken({
        userId: existingUser.id,
        email: existingUser.email,
      });

      cookie['mao_session'].set({
        value: token,
        httpOnly: true,
        path: '/',
        maxAge: 30 * 24 * 60 * 60,
        sameSite: 'lax',
      });

      return Response.redirect(`/?auth_token=${encodeURIComponent(token)}`, 302);
    } catch (err) {
      console.error('GitHub OAuth callback error:', err);
      return Response.redirect('/?error=oauth_internal_error', 302);
    }
  })
  .post('/logout', ({ cookie }) => {
    cookie['mao_session'].remove();
    return { success: true };
  });

