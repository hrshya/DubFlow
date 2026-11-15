"use client";

import { useEffect } from "react";
import { getOrCreateUserId } from "@/lib/user-id";

export function UserIdInitializer() {
  useEffect(() => {
    getOrCreateUserId();
  }, []);

  return null;
}
