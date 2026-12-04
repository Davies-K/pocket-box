import type { Metadata } from "next";
import { Suspense } from "react";
import DrumMachine from "@/components/DrumMachine";

export const metadata: Metadata = {
  title: "Play · Pocketbox",
};

/** /play?groove=<pattern id> opens the kit on that groove. */
export default function PlayPage({ searchParams }: PageProps<"/play">) {
  return (
    <Suspense fallback={<main className="stage" />}>
      <Kit searchParams={searchParams} />
    </Suspense>
  );
}

async function Kit({ searchParams }: Pick<PageProps<"/play">, "searchParams">) {
  const { groove } = await searchParams;
  return <DrumMachine initialPattern={typeof groove === "string" ? groove : undefined} />;
}
