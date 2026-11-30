import type { Request, Response, NextFunction } from 'express';
import { supabasePublic } from '../config/supabase.js';
import { AppError } from './errorHandler.js';

export async function authGuard(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.header('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      throw new AppError('Authentication token is missing.', 401, 'UNAUTHORIZED');
    }

    if (!supabasePublic) {
      throw new AppError(
        'Supabase is not configured on the server. Set SUPABASE_URL and SUPABASE_ANON_KEY.',
        503,
        'SERVICE_UNAVAILABLE',
      );
    }

    const { data, error } = await supabasePublic.auth.getUser(token);
    if (error || !data.user) {
      throw new AppError('Invalid or expired session.', 401, 'UNAUTHORIZED');
    }

    req.user = data.user;
    req.accessToken = token;
    next();
  } catch (err) {
    next(err);
  }
}
