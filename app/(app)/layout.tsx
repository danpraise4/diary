import Link from "next/link";
import { redirect } from "next/navigation";
import { MobileTabBar } from "@/components/mobile-tab-bar";
import { SignOutButton } from "@/components/sign-out-button";
import { createClient } from "@/lib/supabase/server";
import { todayISO } from "@/lib/dates";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .maybeSingle();

  const name =
    profile?.display_name ||
    user.user_metadata?.display_name ||
    user.email?.split("@")[0] ||
    "You";

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header
        className="sticky top-0 z-20 border-b border-line bg-[#0b0b0b]/92 backdrop-blur-md"
        style={{ paddingTop: "env(safe-area-inset-top)" }}
      >
        <div className="mx-auto flex w-full max-w-[720px] items-center justify-between gap-2 px-3 py-2.5 sm:px-4">
          <div className="flex min-w-0 items-center gap-2 sm:gap-4">
            <Link
              href="/"
              className="font-display shrink-0 text-[0.95rem] text-ink"
            >
              Daylogue
            </Link>
            <nav className="hidden items-center gap-0.5 md:flex">
              <Link href="/" className="nav-link">
                Home
              </Link>
              <Link href={`/day/${todayISO()}`} className="nav-link">
                Today
              </Link>
              <Link href="/history" className="nav-link">
                History
              </Link>
              <Link href="/storage" className="nav-link">
                Storage
              </Link>
            </nav>
          </div>
          <div className="flex min-w-0 items-center gap-1 sm:gap-3">
            <p className="hidden max-w-[8rem] truncate text-[0.8125rem] text-muted lg:block">
              {name}
            </p>
            <Link href="/settings/security" className="nav-link">
              Security
            </Link>
            <SignOutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[720px] flex-1 px-3 py-4 pb-24 sm:px-4 sm:py-6 md:pb-6">
        {children}
      </main>

      <MobileTabBar />
    </div>
  );
}
