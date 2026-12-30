import { statusText } from "./event-display";
import { ui } from "./language";
import { useEffect, useRef, useState } from "react";
import { Check, Copy, X } from "lucide-react";
import type { Graph, Entry, Person } from "../src/graph";
export type Selection = {
  kind: "person" | "event" | "place" | "media" | "source" | "organization";
  id: string;
};
export type Pick = (kind: Selection["kind"], id: string) => void;
export type Props = {
  g: Graph;
  portraits: Map<string, string>;
  sourceImages: Map<string, string>;
  sources: Map<string, Graph["sources"][number]>;
  pick: Pick;
  fid: string;
  attached: string[];
  mode: "serve" | "host" | "demo" | "static";
  focus: string;
  layout?: string;
  onFocus: (id: string) => void;
};
export const rtl = (s = "") =>
  /^[^A-Za-z\u0590-\u08ff]*[\u0590-\u08ff]/.test(s);
export { eventYear, eventDate as when, ordered } from "./event-display";
export function dates(p: Person) {
  return !p.born && !p.died
    ? ui("Dates unknown")
    : [
        p.born || "?",
        p.died || (p.life === "living" ? ui("present") : "?"),
      ].join(" – ");
}
export function years(p: Person) {
  const short = (s?: string) => {
    if (!s) return;
    const yr = s.match(/\d{4}/)?.[0];
    if (!yr) return s;
    return (
      (/^before |לפני |^עד /i.test(s)
        ? "< "
        : /בערך|בקירוב|משוער|about|circa|^c[.]|[0-9]–[0-9]/i.test(s)
          ? "c. "
          : "") + yr
    );
  };
  return dates({ ...p, born: short(p.born), died: short(p.died) });
}
const staticFiles = new Map<string, string>();
export function setStaticFiles(g: Graph) {
  for (const m of g.media) if (m.filename) staticFiles.set(m.id, m.filename);
}
export function file(_fid: string, id: string, preview = false) {
  const filename = staticFiles.get(id);
  if (filename)
    return "./files/" + id + "/" + (preview ? "preview.webp" : filename);
  return "/api/file/" + encodeURIComponent(id) + (preview ? "?preview=1" : "");
}
export const about = (e: Entry, id: string) =>
  e.people.includes(id) || e.accounts?.some((x) => x.person === id);
export const relative = (r: Graph["relationships"][number], id: string) =>
  r.from === id ? r.to : r.from;
export const label = (r: Graph["relationships"][number], id: string) =>
  r.kind === "parent"
    ? r.from === id
      ? "Child"
      : "Parent"
    : r.kind === "guardian"
      ? r.from === id
        ? "Ward"
        : "Guardian"
      : r.kind === "uncle_aunt"
        ? r.from === id
          ? "Niece or nephew"
          : "Aunt or uncle"
        : r.kind;
// Records are written by hand in ordinary files, and researchers mark the
// finding inside a paragraph of reasoning, and cite a scan beside it, the way
// they would anywhere else. Render that emphasis and those links instead of
// showing the marks. Bold, italic and web links only, built as elements rather
// than markup, so nothing in an archive can inject HTML, and only an http(s)
// address becomes a link. Text without marks is returned unchanged.
export function emphasis(
  text: string,
): string | (string | React.ReactElement)[] {
  const pattern =
    /\[([^[\]\n]+)\]\((https?:\/\/[^\s()]+)\)|\*\*(?=\S)([^\n]*?\S)\*\*|\*(?=\S)([^*\n]*?\S)\*/g;
  const parts: (string | React.ReactElement)[] = [];
  let last = 0;
  let found: RegExpExecArray | null;
  while ((found = pattern.exec(text))) {
    if (found.index > last) parts.push(text.slice(last, found.index));
    const [, title, href, strong, em] = found;
    parts.push(
      href ? (
        <a
          key={parts.length}
          className="textLink"
          dir="auto"
          href={href}
          target="_blank"
          rel="noreferrer"
        >
          {title}
        </a>
      ) : strong ? (
        <strong key={parts.length}>{emphasis(strong)}</strong>
      ) : (
        <em key={parts.length}>{em}</em>
      ),
    );
    last = found.index + found[0].length;
  }
  if (!parts.length) return text;
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}
export const tentative = (r: { status?: string }) =>
  r.status === "likely" || r.status === "possible" || r.status === "disputed";
// How far a record falls short of certain, for the places that mark it with a
// line or a pattern rather than a word: 0 for an established one, 1 for a
// likely one and 2 for one that is only possible or is disputed. A chain is as
// doubtful as its weakest link, so take the highest of several.
export const doubt = (r: { status?: string }) =>
  !tentative(r) ? 0 : r.status === "likely" ? 1 : 2;
export function Brand() {
  return (
    <a href="/" className="brand" aria-label={ui("Homepage")}>
      <img alt="" src="./swallow.svg" />
      OurFamily.md
    </a>
  );
}
export function CopyText({
  text,
  label = "Copy",
}: {
  text: string;
  label?: string;
}) {
  const [copied, set] = useState(false),
    [manual, manualSet] = useState(false);
  return (
    <>
      <button
        type="button"
        className="soft"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            set(true);
            setTimeout(() => set(false), 2000);
          } catch {
            manualSet(true);
          }
        }}
      >
        {copied ? <Check /> : <Copy />}
        {ui(copied ? "Copied" : label)}
      </button>
      {manual && (
        <textarea
          name="copy"
          aria-label={ui("Copy text")}
          readOnly
          onFocus={(e) => e.target.select()}
          value={text}
        />
      )}
    </>
  );
}
export function Sheet({
  close,
  title,
  children,
  wide = false,
}: {
  close: () => void;
  title: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={wide ? "wide" : ""}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="surface">
        <div className="sheetbar">
          <b>{title}</b>
          <button type="button" aria-label={ui("Close")} onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function Confidence({ status }: { status?: Entry["status"] }) {
  return (
    <span className="confidence" data-status={status ?? "unrated"}>
      {statusText(status)}
    </span>
  );
}

export function Face({
  portraits,
  id,
}: {
  portraits: Props["portraits"];
  id: string;
}) {
  const media = portraits.get(id);
  const [failed, fail] = useState("");
  if (!media || failed === media) return null;
  return (
    <img
      className="face"
      src={file("", media, true)}
      loading="lazy"
      alt=""
      onError={() => fail(media)}
    />
  );
}
