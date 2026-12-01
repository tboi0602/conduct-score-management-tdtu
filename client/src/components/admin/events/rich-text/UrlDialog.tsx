import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Modal } from "@/components/ui/Modal";
import type { UrlDialogKind } from "./constants";

export function UrlDialog({
  kind,
  value,
  onValueChange,
  onSubmit,
  onClose,
}: {
  kind: UrlDialogKind;
  value: string;
  onValueChange: (value: string) => void;
  onSubmit: () => void;
  onClose: () => void;
}) {
  const t = useLanguage().message.editor;
  const isLink = kind === "link";

  return (
    <Modal
      open={kind !== null}
      onClose={onClose}
      title={isLink ? t.linkModalTitle : t.imageModalTitle}
      description={isLink ? t.linkPrompt : t.imagePrompt}
      size="md"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onSubmit();
        }}
      >
        <label htmlFor="editor-url" className="mb-1.5 block text-sm font-semibold text-[#263b58]">
          {t.urlLabel}
        </label>
        <input
          id="editor-url"
          autoFocus
          type="text"
          inputMode="url"
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
          className="min-h-11 w-full rounded-xl border border-[#cdd9e7] px-3.5 text-sm text-[#263b58] outline-none transition hover:border-[#9eb3cd] focus:border-[#154a9b] focus:ring-4 focus:ring-[#154a9b]/10"
        />
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#dce4ef] bg-white px-4 py-2 text-sm font-semibold text-[#52647d] transition hover:border-[#aabbd1]"
          >
            {t.cancel}
          </button>
          <button
            type="submit"
            className="rounded-xl bg-[#154a9b] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#103d82]"
          >
            {t.apply}
          </button>
        </div>
      </form>
    </Modal>
  );
}
