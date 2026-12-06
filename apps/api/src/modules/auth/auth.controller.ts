import type { CookieOptions, Request, Response } from 'express';
import { loginSchema, registerSchema, updateProfileSchema } from '@taskflow/shared';
import type { AuthResponse } from '@taskflow/shared';
import { created, currentUserId, noContent, ok, validate } from '../../core/http.js';
import type { AuthService, SessionResult } from './auth.service.js';

export const REFRESH_COOKIE = 'tf_refresh';

export interface AuthCookieConfig {
  secure: boolean;
  maxAgeMs: number;
}

export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly cookie: AuthCookieConfig,
  ) {}

  register = async (req: Request, res: Response) => {
    const input = validate(registerSchema, req.body);
    const session = await this.auth.register(input, req.get('user-agent'));
    return created(res, this.respondWithSession(res, session));
  };

  login = async (req: Request, res: Response) => {
    const input = validate(loginSchema, req.body);
    const session = await this.auth.login(input, req.get('user-agent'));
    return ok(res, this.respondWithSession(res, session));
  };

  refresh = async (req: Request, res: Response) => {
    try {
      const session = await this.auth.refresh(this.readCookie(req), req.get('user-agent'));
      return ok(res, this.respondWithSession(res, session));
    } catch (err) {
      res.clearCookie(REFRESH_COOKIE, this.cookieOptions());
      throw err;
    }
  };

  logout = async (req: Request, res: Response) => {
    await this.auth.logout(this.readCookie(req));
    res.clearCookie(REFRESH_COOKIE, this.cookieOptions());
    return noContent(res);
  };

  me = async (req: Request, res: Response) => {
    return ok(res, await this.auth.me(currentUserId(req)));
  };

  updateMe = async (req: Request, res: Response) => {
    const input = validate(updateProfileSchema, req.body);
    return ok(res, await this.auth.updateProfile(currentUserId(req), input));
  };

  private respondWithSession(res: Response, session: SessionResult): AuthResponse {
    res.cookie(REFRESH_COOKIE, session.refreshToken, {
      ...this.cookieOptions(),
      maxAge: this.cookie.maxAgeMs,
    });
    return { user: session.user, accessToken: session.accessToken };
  }

  private readCookie(req: Request): string | undefined {
    const value: unknown = req.cookies?.[REFRESH_COOKIE];
    return typeof value === 'string' ? value : undefined;
  }

  /** Scoped to the auth routes so the refresh token is never sent anywhere else. */
  private cookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      secure: this.cookie.secure,
      sameSite: 'strict',
      path: '/api/v1/auth',
    };
  }
}
