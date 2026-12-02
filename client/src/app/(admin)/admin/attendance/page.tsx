import { AdminResourceAccess } from "@/components/admin/AdminResourceAccess";
import { AttendanceEvents } from "@/components/admin/attendance/AttendanceEvents";

export default function AttendancePage() {
  return (
    <div className="h-full min-w-0 overflow-y-auto px-4 py-6 sm:px-7 lg:px-10 lg:py-8">
      <AdminResourceAccess permission="attendance.read">
        <AttendanceEvents />
      </AdminResourceAccess>
    </div>
  );
}
