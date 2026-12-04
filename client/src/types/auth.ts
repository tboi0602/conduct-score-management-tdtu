export type AppRole = string;

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  isStudent?: boolean;
  language?: "vi" | "en";
  role: AppRole;
};
