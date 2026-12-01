import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import { Color, FontSize, TextStyle } from "@tiptap/extension-text-style";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { MAX_IMAGE_BYTES, type UrlDialogKind } from "./constants";
import { CustomImage } from "./CustomImage";
import { formatMessage } from "./formatMessage";

export function useRichTextEditor({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (html: string) => void;
  disabled?: boolean;
}) {
  const t = useLanguage().message.editor;
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dialog, setDialog] = useState<UrlDialogKind>(null);
  const [urlValue, setUrlValue] = useState("");

  const editor = useEditor({
    immediatelyRender: false,
    editable: !disabled,
    extensions: [
      StarterKit,
      Underline,
      TextStyle,
      Color,
      FontSize,
      CustomImage,
      Link.configure({ openOnClick: false, protocols: ["http", "https", "mailto"] }),
    ],
    content: value,
    onUpdate: ({ editor: current }) => onChange(current.isEmpty ? "" : current.getHTML()),
    editorProps: { attributes: { class: "event-rich-content min-h-44 px-4 py-3 outline-none" } },
  });

  useEffect(() => {
    editor?.setEditable(!disabled);
  }, [disabled, editor]);

  const currentLink = editor?.getAttributes("link").href as string | undefined;
  const currentSize = String(editor?.getAttributes("textStyle").fontSize ?? "").replace("px", "");

  const insertImage = (src: string) => {
    (editor?.chain().focus() as any)?.setImage({ src }).run();
  };

  const openDialog = (kind: Exclude<UrlDialogKind, null>) => {
    setUrlValue(kind === "link" ? (currentLink ?? "https://") : "https://");
    setDialog(kind);
  };

  const closeDialog = () => setDialog(null);

  const submitDialog = () => {
    const url = urlValue.trim();
    if (dialog === "link") {
      if (!url) editor?.chain().focus().unsetLink().run();
      else
        editor
          ?.chain()
          .focus()
          .extendMarkRange("link")
          .setLink({ href: url, target: "_blank" })
          .run();
    } else if (dialog === "image" && url) {
      insertImage(url);
    }
    closeDialog();
  };

  const handleImageFile = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (!files.length) return;

    files.forEach((file) => {
      if (!file.type.startsWith("image/")) {
        showToast(formatMessage(t.notAnImage, { name: file.name }), "error");
        return;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        showToast(formatMessage(t.imageTooLarge, { name: file.name }), "error");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string" && reader.result) insertImage(reader.result);
      };
      reader.readAsDataURL(file);
    });
    event.target.value = "";
  };

  return {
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
  };
}
