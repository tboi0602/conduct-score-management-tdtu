"use client";

import { useState, type FormEvent } from "react";

import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import type { KpiEditing } from "@/hooks/faculty-kpi/useFacultyKpi";
import { facultyKpiMessages } from "@/i18n";
import type { KpiTargets } from "@/types/faculty-kpi";

const isPercent = (value: string) => /^\d+$/.test(value) && Number(value) <= 100;

/** Mounted only while editing, so the fields start from the targets being edited. */
export function KpiTargetsModal({
  editing,
  pending,
  error,
  onClose,
  onSave,
}: {
  editing: KpiEditing;
  pending: boolean;
  error: string | null;
  onClose: () => void;
  onSave: (targets: KpiTargets) => void;
}) {
  const { locale } = useLanguage();
  const t = facultyKpiMessages[locale];
  const [maxPoor, setMaxPoor] = useState(String(editing.targets.maxPoorPercent));
  const [minFair, setMinFair] = useState(String(editing.targets.minFairOrAbovePercent));
  const valid = isPercent(maxPoor) && isPercent(minFair);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (valid) {
      onSave({ maxPoorPercent: Number(maxPoor), minFairOrAbovePercent: Number(minFair) });
    }
  };

  return (
    <Modal open onClose={onClose} title={editing.name} size="sm">
      <form onSubmit={submit} className="space-y-3" noValidate>
        <Input
          type="number"
          min={0}
          max={100}
          label={t.maxPoorInput}
          value={maxPoor}
          onChange={(event) => setMaxPoor(event.target.value)}
          error={isPercent(maxPoor) ? null : t.invalidPercent}
        />
        <Input
          type="number"
          min={0}
          max={100}
          label={t.minFairInput}
          value={minFair}
          onChange={(event) => setMinFair(event.target.value)}
          error={isPercent(minFair) ? null : t.invalidPercent}
        />
        {error ? (
          <p role="alert" className="text-xs text-[#b72e3f]">
            {error}
          </p>
        ) : null}
        <div className="flex justify-end">
          <Button type="submit" loading={pending} disabled={!valid}>
            {t.save}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
