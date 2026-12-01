"use client";

import { EditorContent } from "@tiptap/react";
import { RichTextToolbar } from "./rich-text/RichTextToolbar";
import { UrlDialog } from "./rich-text/UrlDialog";
import { useRichTextEditor } from "./rich-text/useRichTextEditor";

export function RichTextEditor({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (html: string) => void;
  disabled?: boolean;
}) {
  const {
    editor,
    fileInputRef,
    dialog,
    urlValue,
    setUrlValue,
    currentLink,
    currentSize,
    openDialog,
    closeDialog,
    submitDialog,
    handleImageFile,
  } = useRichTextEditor({ value, onChange, disabled });

  if (!editor) return <div className="min-h-44 rounded-lg border border-[#d9e2ed] bg-[#f7f9fc]" />;

  return (
    <div className="overflow-hidden rounded-lg border border-[#d9e2ed] bg-white focus-within:border-[#154a9b] focus-within:ring-2 focus-within:ring-[#154a9b]/10">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={handleImageFile}
      />
      <RichTextToolbar
        editor={editor}
        currentLink={currentLink}
        currentSize={currentSize}
        onOpenDialog={openDialog}
        onPickImageFile={() => fileInputRef.current?.click()}
      />
      <EditorContent editor={editor} />
      <UrlDialog
        kind={dialog}
        value={urlValue}
        onValueChange={setUrlValue}
        onSubmit={submitDialog}
        onClose={closeDialog}
      />
    </div>
  );
}
