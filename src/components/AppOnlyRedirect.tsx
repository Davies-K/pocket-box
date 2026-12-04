"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { isStandalone } from "@/lib/standalone";

/** The installed app is just the kit: if it ever lands on the website, send it to /play. */
export default function AppOnlyRedirect() {
  const router = useRouter();
  useEffect(() => {
    if (isStandalone()) router.replace("/play");
  }, [router]);
  return null;
}
