import { Suspense } from "react";
import { EventDetailView } from "./view";

export default function Page({ params }: PageProps<"/events/[id]">) {
  return (
    <Suspense fallback={<p className="text-sm text-stone-600">Loading event…</p>}>
      <EventDetailView params={params} />
    </Suspense>
  );
}
