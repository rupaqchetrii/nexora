import type { Request, Response } from 'express';

export function sendSuccess<T>(req: Request, res: Response, data: T, status = 200): void {
  res.status(status).json({
    data,
    meta: {
      requestId: req.requestId ?? 'unknown',
    },
  });
}
