export function hasManagementAccess(permissions: string[]): boolean {
  return permissions.includes("*") || permissions.includes("admin.access");
}
