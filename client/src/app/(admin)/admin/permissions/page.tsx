import { PermissionsManagement } from "@/components/admin/permissions/PermissionsManagement";
import { AdminResourceAccess } from "@/components/admin/AdminResourceAccess";

export default function PermissionsPage() {
  return (
    <AdminResourceAccess permission="permission.read">
      <PermissionsManagement />
    </AdminResourceAccess>
  );
}
