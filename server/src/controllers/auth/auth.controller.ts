import type { Request, Response } from "express";

import {
  getCurrentUser,
  loginAdmin,
  loginStudent,
  refreshAccessToken,
  revokeRefreshToken,
  switchAccessMode,
  updateCurrentStudentProfile,
  updateUserLanguage,
} from "@services/auth/auth.service";
import type { AuthContext } from "@middleware/auth.middleware";
import { ApiError } from "@utils/ApiError";
import { env } from "@config/env";
import { t } from "../../i18n";

const REFRESH_COOKIE = "refresh_token";
const cookieOptions = {
  httpOnly: true,
  secure: env.nodeEnv === "production",
  sameSite: "lax" as const,
  path: "/api/v1/auth",
  maxAge: 30 * 24 * 60 * 60 * 1000,
};

const { maxAge: _maxAge, ...clearCookieOptions } = cookieOptions;

function cookie(req: Request, name: string): string | null {
  const header = req.headers.cookie;
  if (!header) return null;
  for (const item of header.split(";")) {
    const [key, ...parts] = item.trim().split("=");
    if (key === name) return decodeURIComponent(parts.join("="));
  }
  return null;
}

function sendSession(
  res: Response,
  result: {
    accessToken: string;
    refreshToken: string;
    sessionId: string;
    user: {
      id: string;
      email: string;
      name: string;
      isStudent: boolean;
      language: string;
      role: string | string[];
    };
  },
): void {
  res.cookie(REFRESH_COOKIE, result.refreshToken, cookieOptions);
  const { refreshToken: _refreshToken, sessionId: _sessionId, ...publicSession } = result;
  res.status(200).json({ ok: true, data: publicSession });
}

export async function studentLogin(req: Request, res: Response): Promise<void> {
  const { studentCode, password } = req.body ?? {};
  if (typeof studentCode !== "string" || typeof password !== "string") {
    throw new ApiError(400, t("auth.studentCodeAndPasswordRequired"));
  }
  const result = await loginStudent(studentCode, password);
  sendSession(res, result);
}

export async function switchMode(req: Request, res: Response): Promise<void> {
  const mode = req.body?.mode;
  if (mode !== "STUDENT" && mode !== "ADMIN") {
    throw new ApiError(400, t("auth.invalidMode"));
  }
  const auth = res.locals.auth as AuthContext;
  sendSession(res, await switchAccessMode(auth.sub, mode));
}

export async function adminLogin(req: Request, res: Response): Promise<void> {
  const { email, password } = req.body ?? {};
  if (typeof email !== "string" || typeof password !== "string") {
    throw new ApiError(400, t("auth.emailAndPasswordRequired"));
  }
  const result = await loginAdmin(email, password);
  sendSession(res, result);
}

export async function refreshToken(req: Request, res: Response): Promise<void> {
  const token = cookie(req, REFRESH_COOKIE);
  if (!token) throw new ApiError(401, t("auth.refreshSessionRequired"));
  const result = await refreshAccessToken(token);
  res.cookie(REFRESH_COOKIE, result.refreshToken, cookieOptions);
  res.json({ ok: true, data: { accessToken: result.accessToken } });
}

export async function logout(req: Request, res: Response): Promise<void> {
  const token = cookie(req, REFRESH_COOKIE);
  if (token) await revokeRefreshToken(token);
  res.clearCookie(REFRESH_COOKIE, clearCookieOptions);
  res.status(204).end();
}

export async function me(_req: Request, res: Response): Promise<void> {
  const auth = res.locals.auth as AuthContext;
  res.json({ ok: true, data: await getCurrentUser(auth.sub) });
}

export async function updateMe(req: Request, res: Response): Promise<void> {
  const auth = res.locals.auth as AuthContext;
  const body = req.body as Record<string, unknown> | null;
  if (
    !body ||
    typeof body.name !== "string" ||
    !body.name.trim() ||
    body.name.trim().length > 100
  ) {
    throw new ApiError(400, t("auth.nameLengthRange"));
  }
  const optionalText = (value: unknown, field: string, max: number) => {
    if (value === null || value === undefined || value === "") return null;
    if (typeof value !== "string" || value.trim().length > max)
      throw new ApiError(400, t("auth.invalidField", { field }));
    return value.trim();
  };
  const phone = optionalText(body.phone, "phone", 20);
  if (phone && !/^[+0-9 ()-]{7,20}$/.test(phone))
    throw new ApiError(400, t("auth.invalidField", { field: "phone" }));
  const address = optionalText(body.address, "address", 255);
  let dateOfBirth: Date | null = null;
  if (body.dateOfBirth !== null && body.dateOfBirth !== undefined && body.dateOfBirth !== "") {
    if (typeof body.dateOfBirth !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(body.dateOfBirth))
      throw new ApiError(400, t("auth.invalidField", { field: "dateOfBirth" }));
    dateOfBirth = new Date(`${body.dateOfBirth}T00:00:00.000Z`);
    if (!Number.isFinite(dateOfBirth.getTime()) || dateOfBirth > new Date())
      throw new ApiError(400, t("auth.invalidField", { field: "dateOfBirth" }));
  }
  res.json({
    ok: true,
    data: await updateCurrentStudentProfile(auth.sub, {
      name: body.name.trim(),
      phone,
      address,
      dateOfBirth,
    }),
  });
}

export async function updateLanguage(req: Request, res: Response): Promise<void> {
  const language = req.body?.language;
  if (language !== "vi" && language !== "en") {
    throw new ApiError(400, t("auth.invalidLanguage"), "INVALID_LANGUAGE");
  }
  const auth = res.locals.auth as AuthContext;
  res.json({ ok: true, data: await updateUserLanguage(auth.sub, language) });
}
