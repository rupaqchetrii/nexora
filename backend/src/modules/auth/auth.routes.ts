import { Router } from 'express';
import { env } from '../../config/env.js';
import { supabasePublic, createUserSupabaseClient } from '../../config/supabase.js';
import { authGuard } from '../../middleware/authGuard.js';
import { AppError } from '../../middleware/errorHandler.js';
import { authRateLimiter } from '../../middleware/rateLimiter.js';
import { sendSuccess } from '../../utils/response.js';
import { loginSchema, registerSchema, resetPasswordSchema } from './auth.validators.js';

export const authRouter = Router();

authRouter.use(authRateLimiter);

authRouter.post('/register', async (req, res, next) => {
  try {
    const body = registerSchema.parse(req.body);
    if (!supabasePublic) {
      throw new AppError(
        'Supabase is not configured. Please set SUPABASE_URL and SUPABASE_ANON_KEY.',
        503,
        'SERVICE_UNAVAILABLE',
      );
    }

    const { data, error } = await supabasePublic.auth.signUp({
      email: body.email,
      password: body.password,
      options: {
        data: { display_name: body.displayName },
        emailRedirectTo: `${env.APP_ORIGIN}/login`,
      },
    });

    if (error) {
      throw new AppError(error.message, 400, 'AUTH_REGISTRATION_FAILED');
    }

    sendSuccess(
      req,
      res,
      {
        user: data.user ? { id: data.user.id, email: data.user.email } : null,
        requiresEmailVerification: !data.session,
      },
      201,
    );
  } catch (err) {
    next(err);
  }
});

authRouter.post('/login', async (req, res, next) => {
  try {
    const body = loginSchema.parse(req.body);
    if (!supabasePublic) {
      throw new AppError(
        'Supabase is not configured. Please set SUPABASE_URL and SUPABASE_ANON_KEY.',
        503,
        'SERVICE_UNAVAILABLE',
      );
    }

    const { data, error } = await supabasePublic.auth.signInWithPassword({
      email: body.email,
      password: body.password,
    });

    if (error || !data.session) {
      throw new AppError(error?.message ?? 'Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    sendSuccess(req, res, {
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
      expiresAt: data.session.expires_at,
      user: {
        id: data.user.id,
        email: data.user.email,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/reset-password', async (req, res, next) => {
  try {
    const body = resetPasswordSchema.parse(req.body);
    if (!supabasePublic) {
      throw new AppError(
        'Supabase is not configured. Please set SUPABASE_URL and SUPABASE_ANON_KEY.',
        503,
        'SERVICE_UNAVAILABLE',
      );
    }

    const { error } = await supabasePublic.auth.resetPasswordForEmail(body.email, {
      redirectTo: `${env.APP_ORIGIN}/login`,
    });

    if (error) {
      throw new AppError(error.message, 400, 'PASSWORD_RESET_FAILED');
    }

    sendSuccess(req, res, {
      message: 'If an account exists for this email, a password reset link has been sent.',
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/logout', authGuard, async (req, res, next) => {
  try {
    const client = req.accessToken ? createUserSupabaseClient(req.accessToken) : null;
    if (client) {
      await client.auth.signOut();
    }
    sendSuccess(req, res, { loggedOut: true });
  } catch (err) {
    next(err);
  }
});
