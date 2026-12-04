"use client";

import { useEffect, useRef } from "react";
import { useUrlQueryState } from "@/hooks/shared/useUrlQueryState";

/**
 * Mirrors a create/edit panel into the URL (`?edit=<id>` or `?create=true`) and reopens it when
 * the page is loaded with one of those params. `edit` is resolved against the loaded page, whose
 * number is already kept in the URL.
 */
export function useDrawerUrl<T extends { id: string }>({
  items,
  isLoading,
  isOpen,
  editingId,
  canCreate,
  canEdit,
  openCreate,
  openEdit,
}: {
  items: T[];
  isLoading: boolean;
  isOpen: boolean;
  editingId?: string;
  canCreate: boolean;
  canEdit: boolean;
  openCreate: () => void;
  openEdit: (item: T) => void;
}) {
  const [editParam, setEditParam] = useUrlQueryState("edit");
  const [createParam, setCreateParam] = useUrlQueryState("create");
  const restored = useRef(false);

  useEffect(() => {
    if (restored.current || isLoading) return;
    restored.current = true;
    if (isOpen) return;
    const params = new URLSearchParams(window.location.search);
    const target = items.find((item) => item.id === params.get("edit"));
    if (target && canEdit) openEdit(target);
    else if (params.get("create") === "true" && canCreate) openCreate();
  });

  useEffect(() => {
    if (!restored.current) return;
    const nextEdit = isOpen && editingId ? editingId : "";
    const nextCreate = isOpen && !editingId ? "true" : "";
    if (editParam !== nextEdit) setEditParam(nextEdit);
    if (createParam !== nextCreate) setCreateParam(nextCreate);
  }, [isLoading, isOpen, editingId, editParam, createParam, setEditParam, setCreateParam]);
}
