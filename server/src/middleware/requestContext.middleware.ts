import { randomUUID } from "crypto";
import type { NextFunction, Request, Response } from "express";

import { runWithLanguage, type ServerLanguage } from "../i18n";

const REQUEST_ID_HEADER = "x-request-id";
const ACCEPT_LANGUAGE_HEADER = "accept-language";

export type RequestLanguage = ServerLanguage;

function parseRequestLanguage(headerValue: string | undefined): RequestLanguage {
  if (!headerValue) return "vi";
  const primary = headerValue.split(",")[0]?.trim().toLowerCase() ?? "";
  return primary.startsWith("en") ? "en" : "vi";
}

export function requestContext(req: Request, res: Response, next: NextFunction): void {
  const supplied = req.header(REQUEST_ID_HEADER)?.trim();
  const requestId = supplied && supplied.length <= 128 ? supplied : randomUUID();
  const language = parseRequestLanguage(req.header(ACCEPT_LANGUAGE_HEADER));
  res.locals.requestId = requestId;
  res.locals.language = language;
  res.setHeader("X-Request-ID", requestId);
  res.setHeader("Content-Language", language);
  runWithLanguage(language, next);
}
