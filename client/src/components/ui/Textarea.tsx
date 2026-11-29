"use client";

import { forwardRef, type TextareaHTMLAttributes } from "react";

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string | null;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, error, className = "", readOnly, ...props },
  ref,
) {
  const textareaNode = (
    <textarea
      ref={ref}
      readOnly={readOnly}
      className={`w-full rounded-lg border border-[#cdd9e7] px-3 py-2 text-sm text-[#102a50] outline-none transition focus:border-[#154a9b] focus-visible:outline-none ${
        readOnly ? "cursor-not-allowed bg-[#f4f7fb] text-[#68788d]" : "bg-white"
      } ${error ? "border-[#b72e3f]" : ""} ${className}`}
      {...props}
    />
  );

  if (!label && !error) return textareaNode;

  return (
    <label className="block text-sm font-semibold text-[#263b58]">
      {label ? <span className="mb-1.5 block">{label}</span> : null}
      {textareaNode}
      {error ? (
        <span className="mt-1 block text-xs font-normal text-[#b72e3f]">{error}</span>
      ) : null}
    </label>
  );
});
