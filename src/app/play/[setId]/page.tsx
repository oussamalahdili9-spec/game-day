import type { Metadata } from "next";
import { Suspense } from "react";
import { PlayScreen } from "@/components/play/PlayScreen";

export const metadata: Metadata = { title: "Play" };

export default async function PlayPage({ params }: { params: Promise<{ setId: string }> }) {
  const { setId } = await params;
  return (
    <Suspense>
      <PlayScreen setId={setId} />
    </Suspense>
  );
}
