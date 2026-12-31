"use client";

import { usePathname } from "next/navigation";
import Navbar from "@/components/Navbar";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLoginPage = pathname === "/login";

  if (isLoginPage) {
    return <main className="flex-1 min-h-screen">{children}</main>;
  }

  return (
    <div className="flex w-full min-w-0 flex-col lg:contents">
      <Navbar />
      <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 lg:ml-[var(--sidebar-width)] lg:px-8 lg:py-8 transition-colors duration-200">
        {children}
      </main>
    </div>
  );
}
