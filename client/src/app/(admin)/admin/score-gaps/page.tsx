import { AdminResourceAccess } from "@/components/admin/AdminResourceAccess";
import { ScoreGapWorkspace } from "@/components/admin/score-gaps/ScoreGapWorkspace";

export default function ScoreGapsPage() {
  return (
    <AdminResourceAccess permission="conduct-score.read">
      <ScoreGapWorkspace />
    </AdminResourceAccess>
  );
}
