import { AdminResourceAccess } from "@/components/admin/AdminResourceAccess";
import { AttendanceWorkspace } from "@/components/admin/attendance/AttendanceWorkspace";

export default function AttendanceEventPage({ params }: { params: { id: string } }) {
  return (
    <div className="h-full min-w-0 overflow-y-auto px-3 py-4 sm:px-5 sm:py-5 lg:p-6">
      <AdminResourceAccess permission="attendance.read">
        <AttendanceWorkspace eventId={params.id} />
      </AdminResourceAccess>
    </div>
  );
}
