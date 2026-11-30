import type { User } from '@supabase/supabase-js';

declare global {
  namespace Express {
    interface Request {
      requestId?: string;
      user?: User;
      accessToken?: string;
    }
  }
}

export {};
