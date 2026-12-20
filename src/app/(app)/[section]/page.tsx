import { NAV } from "@/components/shell/nav";
import { ComingSoon } from "./ComingSoon";

// Pre-builds one page per designed section; real screens replace these one by one.
const DONE = ["/", "/plan", "/settings", "/habits", "/goals", "/projects", "/challenges", "/bucket", "/library", "/learning", "/workouts", "/tasks", "/analytics", "/calendar", "/notes", "/boards", "/media"];

export function generateStaticParams() {
  const left = NAV.filter((n) => !DONE.includes(n.href)).map((n) => ({ section: n.href.slice(1) }));
  // Next requires at least one param; every designed section is built now, so keep a placeholder.
  return left.length ? left : [{ section: "soon" }];
}

export default async function Page({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  return <ComingSoon section={section} />;
}
