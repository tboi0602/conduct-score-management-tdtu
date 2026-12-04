import bcrypt from "bcryptjs";
import { createHash, randomUUID, timingSafeEqual } from "crypto";
import jwt from "jsonwebtoken";

import { signAccessToken, signRefreshToken, verifyRefreshToken, type AppRole } from "@config/auth";
import { prisma } from "@config/prisma";
import { redisClient } from "@redis";
import { hasManagementAccess } from "@services/auth/access";
import { ApiError } from "@utils/ApiError";
import { t } from "../../i18n";

export type LoginMode = "STUDENT" | "ADMIN";
export type UserLanguage = "vi" | "en";

export async function getCurrentUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      isStudent: true,
      status: true,
      language: true,
      primaryFaculty: { select: { id: true, code: true, name: true } },
      student: {
        select: {
          id: true,
          userId: true,
          classId: true,
          studentCode: true,
          phone: true,
          address: true,
          dateOfBirth: true,
          class: {
            select: {
              id: true,
              code: true,
              name: true,
              major: {
                select: {
                  id: true,
                  code: true,
                  name: true,
                  faculty: { select: { id: true, code: true, name: true } },
                },
              },
            },
          },
        },
      },
      userRoles: {
        select: {
          role: {
            select: {
              id: true,
              code: true,
              displayName: true,
              rolePermissions: {
                select: {
                  permission: {
                    select: { id: true, permission: true, description: true },
                  },
                },
              },
            },
          },
        },
      },
    },
  });
  if (!user) throw new ApiError(404, t("auth.userNotFound"));
  if (user.status === "DISABLED") throw new ApiError(403, t("auth.accountDisabled"));
  const permissions = [
    ...new Map(
      user.userRoles.flatMap(({ role }) =>
        role.rolePermissions.map(({ permission }) => [permission.id, permission] as const),
      ),
    ).values(),
  ];
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    isStudent: user.isStudent,
    language: user.language,
    roles: user.userRoles.map(({ role }) => ({
      id: role.id,
      code: role.code,
      displayName: role.displayName,
    })),
    permissions,
    effectiveFaculty: user.student?.class?.major.faculty ?? user.primaryFaculty,
    student: user.student,
  };
}

export async function updateCurrentStudentProfile(
  userId: string,
  input: {
    name: string;
    phone: string | null;
    address: string | null;
    dateOfBirth: Date | null;
  },
) {
  const student = await prisma.student.findUnique({ where: { userId }, select: { id: true } });
  if (!student) throw new ApiError(409, t("auth.studentProfileRequired"));
  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { name: input.name } }),
    prisma.student.update({
      where: { id: student.id },
      data: {
        phone: input.phone,
        address: input.address,
        dateOfBirth: input.dateOfBirth,
      },
    }),
  ]);
  return getCurrentUser(userId);
}

function hashRefreshToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

async function issueTokenPair(userId: string, role: AppRole) {
  const identity = { sub: userId, role };
  const accessToken = signAccessToken(identity);
  const sessionId = randomUUID();
  const refreshToken = signRefreshToken(identity, sessionId);
  const decoded = jwt.decode(refreshToken) as { exp?: number } | null;
  if (!decoded?.exp) throw new ApiError(500, t("auth.unableToCreateRefreshToken"));

  const ttlSec = Math.max(decoded.exp - Math.floor(Date.now() / 1000), 1);
  await redisClient.setRefreshSession(
    sessionId,
    { tokenHash: hashRefreshToken(refreshToken), role, userId },
    ttlSec,
  );
  return { accessToken, refreshToken, sessionId };
}

export async function refreshAccessToken(refreshToken: string) {
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw new ApiError(401, t("auth.invalidOrExpiredRefreshToken"));
  }

  if (!payload.jti) throw new ApiError(401, t("auth.invalidRefreshSession"));
  const session = await redisClient.getRefreshSession(payload.jti);
  if (!session) throw new ApiError(401, t("auth.refreshTokenRevoked"));

  const receivedHash = Buffer.from(hashRefreshToken(refreshToken), "hex");
  const storedHash = Buffer.from(session.tokenHash, "hex");
  if (receivedHash.length !== storedHash.length || !timingSafeEqual(receivedHash, storedHash)) {
    throw new ApiError(401, t("auth.refreshTokenRevoked"));
  }

  if (session.userId !== payload.sub) throw new ApiError(401, t("auth.invalidRefreshSession"));
  const currentRole = session.role as AppRole;
  const activeUser = await prisma.user.findFirst({
    where: {
      id: payload.sub,
      status: "ACTIVE",
    },
    select: { id: true },
  });
  if (!activeUser) {
    await redisClient.revokeRefreshSession(payload.jti);
    throw new ApiError(401, t("auth.accountDisabledOrUnavailable"));
  }

  await redisClient.revokeRefreshSession(payload.jti);
  return issueTokenPair(payload.sub, currentRole);
}

export async function revokeRefreshToken(refreshToken: string): Promise<void> {
  try {
    const payload = verifyRefreshToken(refreshToken);
    if (payload.jti) await redisClient.revokeRefreshSession(payload.jti);
  } catch {
    // Logout remains idempotent for expired or malformed cookies.
  }
}

export async function loginAdmin(email: string, password: string) {
  const user = await prisma.user.findUnique({
    where: { email: email.trim().toLowerCase() },
    include: {
      userRoles: {
        include: {
          role: {
            include: {
              rolePermissions: { include: { permission: { select: { permission: true } } } },
            },
          },
        },
      },
    },
  });
  if (!user?.password || !(await bcrypt.compare(password, user.password))) {
    throw new ApiError(401, t("auth.invalidEmailOrPassword"));
  }
  if (user.status === "DISABLED") throw new ApiError(403, t("auth.accountDisabled"));
  const permissions = user.userRoles.flatMap(({ role }) =>
    role.rolePermissions.map(({ permission }) => permission.permission),
  );
  if (user.isStudent && !hasManagementAccess(permissions)) {
    throw new ApiError(403, t("auth.noManagementPermissions"));
  }
  const sessionRole = user.userRoles[0]?.role.code ?? "STAFF";

  return {
    ...(await issueTokenPair(user.id, sessionRole)),
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      isStudent: user.isStudent,
      language: user.language,
      role: sessionRole,
    },
  };
}

export async function loginStudent(studentCode: string, password: string) {
  const normalizedCode = studentCode.trim().toUpperCase();
  const student = await prisma.student.findUnique({
    where: { studentCode: normalizedCode },
    include: {
      user: {
        include: { userRoles: { include: { role: true } } },
      },
    },
  });
  const user = student?.user;
  if (!user?.password || !(await bcrypt.compare(password, user.password))) {
    throw new ApiError(401, t("auth.invalidStudentCodeOrPassword"));
  }
  if (user.status === "DISABLED") throw new ApiError(403, t("auth.accountDisabled"));
  if (!user.isStudent) throw new ApiError(403, t("auth.studentLoginOnly"));
  const sessionRole = user.userRoles[0]?.role.code ?? "STUDENT";

  return {
    ...(await issueTokenPair(user.id, sessionRole)),
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      isStudent: user.isStudent,
      language: user.language,
      role: sessionRole,
    },
  };
}

export async function switchAccessMode(userId: string, mode: LoginMode) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      isStudent: true,
      status: true,
      language: true,
      userRoles: {
        select: {
          role: {
            select: {
              code: true,
              rolePermissions: { select: { permission: { select: { permission: true } } } },
            },
          },
        },
      },
    },
  });
  if (!user || user.status === "DISABLED") {
    throw new ApiError(403, t("auth.accountDisabledOrUnavailable"));
  }

  const permissions = user.userRoles.flatMap(({ role }) =>
    role.rolePermissions.map(({ permission }) => permission.permission),
  );
  if (mode === "ADMIN" && user.isStudent && !hasManagementAccess(permissions)) {
    throw new ApiError(403, t("auth.noManagementPermissions"));
  }
  if (mode === "STUDENT" && !user.isStudent) {
    throw new ApiError(403, t("auth.notStudentAccount"));
  }
  const role = user.userRoles[0]?.role.code ?? (user.isStudent ? "STUDENT" : "STAFF");

  return {
    ...(await issueTokenPair(user.id, role)),
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      isStudent: user.isStudent,
      language: user.language,
      role,
    },
  };
}

export async function updateUserLanguage(userId: string, language: UserLanguage) {
  return prisma.user.update({
    where: { id: userId },
    data: { language },
    select: { id: true, language: true },
  });
}
