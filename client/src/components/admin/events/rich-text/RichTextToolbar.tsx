import {
  Bold,
  ExternalLink,
  Image as ImageIcon,
  ImageUp,
  Italic,
  Link2,
  List,
  ListOrdered,
  Redo2,
  Strikethrough,
  Underline as UnderlineIcon,
  Undo2,
  Unlink,
} from "lucide-react";
import type { Editor } from "@tiptap/react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { FONT_SIZES, HEADING_LEVELS, TEXT_COLORS, type UrlDialogKind } from "./constants";
import { formatMessage } from "./formatMessage";
import { ToolbarButton } from "./ToolbarButton";

export function RichTextToolbar({
  editor,
  currentLink,
  currentSize,
  onOpenDialog,
  onPickImageFile,
}: {
  editor: Editor;
  currentLink?: string;
  currentSize: string;
  onOpenDialog: (kind: Exclude<UrlDialogKind, null>) => void;
  onPickImageFile: () => void;
}) {
  const t = useLanguage().message.editor;

  return (
    <div className="flex flex-wrap items-center gap-1.5 border-b border-[#e6ebf2] bg-[#f7f9fc] p-2">
      <ToolbarButton
        label={t.bold}
        active={editor.isActive("bold")}
        onClick={() => editor.chain().focus().toggleBold().run()}
      >
        <Bold size={15} />
      </ToolbarButton>
      <ToolbarButton
        label={t.italic}
        active={editor.isActive("italic")}
        onClick={() => editor.chain().focus().toggleItalic().run()}
      >
        <Italic size={15} />
      </ToolbarButton>
      <ToolbarButton
        label={t.underline}
        active={editor.isActive("underline")}
        onClick={() => editor.chain().focus().toggleUnderline().run()}
      >
        <UnderlineIcon size={15} />
      </ToolbarButton>
      <ToolbarButton
        label={t.strike}
        active={editor.isActive("strike")}
        onClick={() => editor.chain().focus().toggleStrike().run()}
      >
        <Strikethrough size={15} />
      </ToolbarButton>
      <CustomSelect
        className="w-28"
        ariaLabel={t.fontSize}
        placeholder={t.fontSize}
        value={currentSize}
        options={FONT_SIZES.map((size) => ({ value: String(size), label: `${size}px` }))}
        onChange={(size) => {
          if (size) editor.chain().focus().setFontSize(`${size}px`).run();
          else editor.chain().focus().unsetFontSize().run();
        }}
      />
      {TEXT_COLORS.map((color) => (
        <button
          key={color}
          type="button"
          aria-label={formatMessage(t.colorOption, { color })}
          className="h-7 w-7 rounded-lg border border-white shadow ring-1 ring-[#cbd5e1]"
          style={{ backgroundColor: color }}
          onClick={() => editor.chain().focus().setColor(color).run()}
        />
      ))}
      <input
        aria-label={t.textColor}
        type="color"
        className="h-7 w-8 cursor-pointer rounded"
        onChange={(event) => editor.chain().focus().setColor(event.target.value).run()}
      />
      {HEADING_LEVELS.map((level) => (
        <ToolbarButton
          key={level}
          label={formatMessage(t.heading, { level })}
          active={editor.isActive("heading", { level })}
          onClick={() => editor.chain().focus().toggleHeading({ level }).run()}
        >
          <span className="text-xs font-bold">H{level}</span>
        </ToolbarButton>
      ))}
      <ToolbarButton
        label={t.bulletList}
        active={editor.isActive("bulletList")}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
      >
        <List size={15} />
      </ToolbarButton>
      <ToolbarButton
        label={t.orderedList}
        active={editor.isActive("orderedList")}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
      >
        <ListOrdered size={15} />
      </ToolbarButton>
      <ToolbarButton
        label={t.link}
        active={editor.isActive("link")}
        onClick={() => onOpenDialog("link")}
      >
        <Link2 size={15} />
      </ToolbarButton>
      <ToolbarButton
        label={t.removeLink}
        disabled={!currentLink}
        onClick={() => editor.chain().focus().extendMarkRange("link").unsetLink().run()}
      >
        <Unlink size={15} />
      </ToolbarButton>
      <ToolbarButton label={t.insertImage} onClick={() => onOpenDialog("image")}>
        <ImageIcon size={15} />
      </ToolbarButton>
      <ToolbarButton label={t.uploadImage} onClick={onPickImageFile}>
        <ImageUp size={15} />
      </ToolbarButton>
      {currentLink ? (
        <ToolbarButton
          label={t.openLink}
          onClick={() => window.open(currentLink, "_blank", "noopener,noreferrer")}
        >
          <ExternalLink size={15} />
        </ToolbarButton>
      ) : null}
      <ToolbarButton
        label={t.undo}
        disabled={!editor.can().undo()}
        onClick={() => editor.chain().focus().undo().run()}
      >
        <Undo2 size={15} />
      </ToolbarButton>
      <ToolbarButton
        label={t.redo}
        disabled={!editor.can().redo()}
        onClick={() => editor.chain().focus().redo().run()}
      >
        <Redo2 size={15} />
      </ToolbarButton>
    </div>
  );
}
