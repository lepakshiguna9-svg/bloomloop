import { Suspense } from "react";
import { EventDetailView } from "./view";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-sm text-olive-2">Loading event</p>}>
      <EventDetailView params={params} />
    </Suspense>
  );
}
