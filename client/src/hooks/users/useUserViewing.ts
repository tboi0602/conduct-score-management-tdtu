"use client";

import { useEffect, useRef, useState } from "react";
import { adminService } from "@/services/admin";
import type { AdminUser } from "@/types/admin";

/** The user shown in the quick-view drawer, kept in sync with the `?open=<id>` URL param. */
export function useUserViewing({
  items,
  isModalOpen,
  scoped,
  openId,
  setOpenId,
}: {
  items: AdminUser[];
  isModalOpen: boolean;
  scoped: boolean;
  openId: string;
  setOpenId: (id: string) => void;
}) {
  const [viewing, setViewing] = useState<AdminUser | null>(null);
  const lastFetchedIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!openId) {
      lastFetchedIdRef.current = null;
      return;
    }
    if (isModalOpen) return;
    if (viewing?.id !== openId) {
      const found = items.find((item) => item.id === openId);
      if (found) setViewing(found);
    }
    if (scoped || lastFetchedIdRef.current === openId) return;
    lastFetchedIdRef.current = openId;
    let cancelled = false;
    adminService
      .getUser(openId)
      .then((res) => {
        if (!cancelled) setViewing(res.data);
      })
      .catch(() => {
        // Fallback to list item if detail fetch fails
      });
    return () => {
      cancelled = true;
    };
  }, [openId, isModalOpen, items, scoped, viewing?.id]);

  const openViewing = (item: AdminUser) => {
    setViewing(item);
    setOpenId(item.id);
  };

  const closeViewing = () => {
    lastFetchedIdRef.current = null;
    setViewing(null);
    setOpenId("");
  };

  return { viewing, setViewing, openViewing, closeViewing };
}
