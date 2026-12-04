import { StudentEventDetail } from "@/components/student/events/StudentEventDetail";

export default function EventDetailPage({ params }: { params: { slug: string } }) {
  return <StudentEventDetail key={params.slug} slug={params.slug} />;
}
