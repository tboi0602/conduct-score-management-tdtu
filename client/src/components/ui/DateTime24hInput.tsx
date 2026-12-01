"use client";

import { useState } from "react";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { Input } from "@/components/ui/Input";

const HOURS = Array.from({ length: 24 }, (_, i) => {
  const v = String(i).padStart(2, "0");
  return { value: v, label: v };
});

const MINUTES = Array.from({ length: 60 }, (_, i) => {
  const v = String(i).padStart(2, "0");
  return { value: v, label: v };
});

export function DateTime24hInput({
  label,
  name,
  defaultValue = "",
  required = false,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  required?: boolean;
}) {
  const [initialDate = "", initialTime = "00:00"] = defaultValue ? defaultValue.split("T") : [];
  const [initialHour = "00", initialMinute = "00"] = initialTime.split(":");

  const [date, setDate] = useState(initialDate);
  const [hour, setHour] = useState(initialHour.slice(0, 2) || "00");
  const [minute, setMinute] = useState(initialMinute.slice(0, 2) || "00");

  const combined = date ? `${date}T${hour}:${minute}` : "";

  return (
    <div className="min-w-0 space-y-1.5 text-sm font-semibold text-[#263b58]">
      <span>{label}</span>
      <input type="hidden" name={name} value={combined} />
      <div className="grid grid-cols-[minmax(0,1fr)_72px_72px] gap-1.5">
        <Input
          type="date"
          required={required}
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
        <CustomSelect
          value={hour}
          onChange={setHour}
          options={HOURS}
          placeholder="HH"
          ariaLabel={`${label} HH`}
        />
        <CustomSelect
          value={minute}
          onChange={setMinute}
          options={MINUTES}
          placeholder="mm"
          ariaLabel={`${label} mm`}
        />
      </div>
    </div>
  );
}
