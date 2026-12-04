import type { CookieOptions, Request, Response } from 'express';

export const REFRESH_COOKIE = 'rt';

function options(secure: boolean): CookieOptions {
  return { httpOnly: true, sameSite: 'lax', path: '/api/auth', secure };
}

/** Refresh token só em cookie httpOnly: JavaScript da página não lê (FR-009). */
export const refreshCookie = {
  set(res: Response, token: string, { secure, days }: { secure: boolean; days: number }) {
    res.cookie(REFRESH_COOKIE, token, { ...options(secure), maxAge: days * 86_400_000 });
  },
  clear(res: Response, secure: boolean) {
    res.clearCookie(REFRESH_COOKIE, options(secure));
  },
  read(req: Request): string | undefined {
    const value = (req.cookies as Record<string, unknown> | undefined)?.[REFRESH_COOKIE];
    return typeof value === 'string' ? value : undefined;
  },
};
