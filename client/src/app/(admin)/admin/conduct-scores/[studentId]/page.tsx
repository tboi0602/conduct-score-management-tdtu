import { ConductScoreDetails } from "@/components/admin/conduct-scores/ConductScoreDetails";

export default function ConductScoreDetailPage({
  params,
  searchParams,
}: {
  params: { studentId: string };
  searchParams: { semesterId?: string };
}) {
  return (
    <div className="h-full min-w-0 overflow-y-auto px-4 py-6 sm:px-7 lg:px-10 lg:py-8">
      <ConductScoreDetails
        studentId={params.studentId}
        semesterId={searchParams.semesterId ?? ""}
      />
    </div>
  );
}
