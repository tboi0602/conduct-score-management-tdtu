import { AsyncLocalStorage } from "async_hooks";

import { academicMessages } from "./academic";
import { appealsMessages } from "./appeals";
import { attendanceMessages } from "./attendance";
import { authMessages } from "./auth";
import { conductScoreMessages } from "./conductScore";
import { criteriaMessages } from "./criteria";
import { dashboardMessages } from "./dashboard";
import { eventsMessages } from "./events";
import { notificationsMessages } from "./notifications";
import { organizersMessages } from "./organizers";
import { rbacMessages } from "./rbac";
import { reportsMessages } from "./reports";
import { scheduleMessages } from "./schedule";
import { scoreGapMessages } from "./scoreGap";
import { semesterMessages } from "./semester";
import { systemMessages } from "./system";
import { userMessages } from "./user";
import { utilsMessages } from "./utils";

export type ServerLanguage = "vi" | "en";

const dictionaries = {
  vi: {
    system: systemMessages.vi,
    academic: academicMessages.vi,
    appeals: appealsMessages.vi,
    attendance: attendanceMessages.vi,
    auth: authMessages.vi,
    conductScore: conductScoreMessages.vi,
    criteria: criteriaMessages.vi,
    dashboard: dashboardMessages.vi,
    events: eventsMessages.vi,
    notifications: notificationsMessages.vi,
    organizers: organizersMessages.vi,
    rbac: rbacMessages.vi,
    reports: reportsMessages.vi,
    schedule: scheduleMessages.vi,
    scoreGap: scoreGapMessages.vi,
    semester: semesterMessages.vi,
    user: userMessages.vi,
    utils: utilsMessages.vi,
  },
  en: {
    system: systemMessages.en,
    academic: academicMessages.en,
    appeals: appealsMessages.en,
    attendance: attendanceMessages.en,
    auth: authMessages.en,
    conductScore: conductScoreMessages.en,
    criteria: criteriaMessages.en,
    dashboard: dashboardMessages.en,
    events: eventsMessages.en,
    notifications: notificationsMessages.en,
    organizers: organizersMessages.en,
    rbac: rbacMessages.en,
    reports: reportsMessages.en,
    schedule: scheduleMessages.en,
    scoreGap: scoreGapMessages.en,
    semester: semesterMessages.en,
    user: userMessages.en,
    utils: utilsMessages.en,
  },
} as const;

type Dictionary = (typeof dictionaries)["vi"];

type NestedKeys<T, Prefix extends string = ""> = {
  [K in keyof T & string]: T[K] extends string
    ? `${Prefix}${K}`
    : NestedKeys<T[K], `${Prefix}${K}.`>;
}[keyof T & string];

export type ServerMessageKey = NestedKeys<Dictionary>;
export type TranslationParams = Record<string, string | number>;

const languageStorage = new AsyncLocalStorage<ServerLanguage>();

export function runWithLanguage<T>(language: ServerLanguage, fn: () => T): T {
  return languageStorage.run(language, fn);
}

export function getCurrentLanguage(
  fallback: ServerLanguage = process.env.NODE_ENV === "test" ? "en" : "vi",
): ServerLanguage {
  return languageStorage.getStore() ?? fallback;
}

function interpolate(template: string, params?: TranslationParams): string {
  if (!params) return template;
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) =>
    params[key] !== undefined ? String(params[key]) : `{{${key}}}`,
  );
}

export function t(
  keyOrSelector: ServerMessageKey | ((messages: (typeof dictionaries)[ServerLanguage]) => string),
  paramsOrLanguage?: TranslationParams | ServerLanguage,
  language?: ServerLanguage,
): string {
  const resolvedLanguage =
    typeof paramsOrLanguage === "string" ? paramsOrLanguage : (language ?? getCurrentLanguage());
  const params = typeof paramsOrLanguage === "object" ? paramsOrLanguage : undefined;

  const dict = dictionaries[resolvedLanguage] ?? dictionaries.vi;
  if (typeof keyOrSelector === "function") {
    return interpolate(keyOrSelector(dict), params);
  }

  let current: unknown = dict;
  for (const part of keyOrSelector.split(".")) {
    if (!current || typeof current !== "object") return keyOrSelector;
    current = (current as Record<string, unknown>)[part];
  }
  return typeof current === "string" ? interpolate(current, params) : keyOrSelector;
}
