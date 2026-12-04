import { redirect } from "next/navigation";

/** Old detail links open the same student in the list's side panel. */
export default function ConductScoreDetailPage({
  params,
  searchParams,
}: {
  params: { studentId: string };
  searchParams: { semesterId?: string };
}) {
  const query = new URLSearchParams({ student: params.studentId });
  if (searchParams.semesterId) query.set("semesterId", searchParams.semesterId);
  redirect(`/admin/conduct-scores?${query}`);
}
