import { AdminResourceAccess } from "@/components/admin/AdminResourceAccess";
import { FacultyKpiManagement } from "@/components/admin/faculty-kpi/FacultyKpiManagement";

export default function FacultyKpiPage() {
  return (
    <AdminResourceAccess permission="dashboard.read">
      <FacultyKpiManagement />
    </AdminResourceAccess>
  );
}
