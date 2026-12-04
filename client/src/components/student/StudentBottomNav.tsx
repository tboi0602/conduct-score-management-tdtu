import Link from "next/link";
import { Award, CalendarDays, QrCode, type LucideIcon } from "lucide-react";

type Item = { href: string; label: string };

const CORNERS = [
  "left-2.5 top-2.5 rounded-tl-md border-l-2 border-t-2",
  "right-2.5 top-2.5 rounded-tr-md border-r-2 border-t-2",
  "bottom-2.5 left-2.5 rounded-bl-md border-b-2 border-l-2",
  "bottom-2.5 right-2.5 rounded-br-md border-b-2 border-r-2",
];

/** Mobile-only tab bar: events and conduct score around a floating QR scanner button. */
export function StudentBottomNav({
  label,
  pathname,
  events,
  scanner,
  score,
}: {
  label: string;
  pathname: string;
  events?: Item;
  scanner: Item;
  score?: Item;
}) {
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <nav
      aria-label={label}
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 items-end border-t border-[#d8e2ed] bg-white px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 lg:hidden"
    >
      {events ? <Tab {...events} icon={CalendarDays} active={isActive(events.href)} /> : <span />}
      <Link
        href={scanner.href}
        aria-current={isActive(scanner.href) ? "page" : undefined}
        className="flex flex-col items-center gap-1 text-[11px] font-bold text-[#154a9b]"
      >
        <span className="relative -mt-9 grid h-16 w-16 place-items-center overflow-hidden rounded-full bg-[#154a9b] text-white shadow-[0_10px_24px_-8px_rgba(21,74,155,.8)] ring-4 ring-white transition active:scale-95">
          {CORNERS.map((corner) => (
            <span
              key={corner}
              aria-hidden="true"
              className={`absolute h-3 w-3 border-white ${corner}`}
            />
          ))}
          <QrCode size={26} aria-hidden="true" />
          <span
            aria-hidden="true"
            className="absolute inset-x-3 h-0.5 animate-[qr-scan_1.8s_ease-in-out_infinite] rounded-full bg-[#7dd3fc] shadow-[0_0_8px_2px_rgba(125,211,252,.8)] motion-reduce:hidden"
          />
        </span>
        {scanner.label}
      </Link>
      {score ? <Tab {...score} icon={Award} active={isActive(score.href)} /> : <span />}
    </nav>
  );
}

function Tab({ href, label, icon: Icon, active }: Item & { icon: LucideIcon; active: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg text-center text-[11px] font-bold ${
        active ? "text-[#154a9b]" : "text-[#66758a]"
      }`}
    >
      <Icon size={20} aria-hidden="true" />
      {label}
    </Link>
  );
}
