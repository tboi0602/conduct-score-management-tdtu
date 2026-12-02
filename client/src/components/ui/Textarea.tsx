"use client";

import { forwardRef, useId, type TextareaHTMLAttributes } from "react";

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string | null;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, error, className = "", readOnly, id, ...props },
  ref,
) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const textareaNode = (
    <textarea
      ref={ref}
      id={fieldId}
      readOnly={readOnly}
      className={`w-full rounded-lg border border-[#cdd9e7] px-3 py-2 text-sm text-[#102a50] outline-none transition focus:border-[#154a9b] focus-visible:outline-none ${
        readOnly ? "cursor-not-allowed bg-[#f4f7fb] text-[#68788d]" : "bg-white"
      } ${error ? "border-[#b72e3f]" : ""} ${className}`}
      {...props}
    />
  );

  if (!label && !error) return textareaNode;

  return (
    <div className="block text-sm font-semibold text-[#263b58]">
      {label ? (
        <label htmlFor={fieldId} className="mb-1.5 block">
          {label}
        </label>
      ) : null}
      {textareaNode}
      {error ? (
        <span className="mt-1 block text-xs font-normal text-[#b72e3f]">{error}</span>
      ) : null}
    </div>
  );
});
