"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Bust the App Router client cache so the activity grid stays fresh. */
export function RefreshOnMount() {
  const router = useRouter();

  useEffect(() => {
    router.refresh();
  }, [router]);

  return null;
}
