import { NAV } from "@/components/shell/nav";
import { ComingSoon } from "./ComingSoon";

// Pre-builds one page per designed section; real screens replace these one by one.
export function generateStaticParams() {
  return NAV.filter((n) => n.href !== "/" && n.href !== "/plan" && n.href !== "/settings" && n.href !== "/habits" && n.href !== "/goals" && n.href !== "/projects" && n.href !== "/challenges" && n.href !== "/bucket" && n.href !== "/library" && n.href !== "/learning" && n.href !== "/workouts" && n.href !== "/tasks" && n.href !== "/analytics").map((n) => ({
    section: n.href.slice(1),
  }));
}

export default async function Page({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  return <ComingSoon section={section} />;
}
