"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Sun, Moon, LogOut } from "lucide-react";
import { SquaresFour as LayoutDashboard, UsersThree as Users, CalendarDots as Calendar } from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";
import { useTheme } from "@/components/ThemeContext";

export default function Navbar() {
  const reduceMotion = useReducedMotion();
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  };

  const navItems = [
    { name: "Overview", href: "/", icon: LayoutDashboard },
    { name: "Events", href: "/events", icon: Calendar },
    { name: "Members", href: "/members", icon: Users },
  ];

  return (
    <aside className="grid grid-cols-[1fr_auto_auto] items-center border-b bg-csi-sidebar border-csi-border lg:fixed lg:top-0 lg:left-0 lg:z-50 lg:flex lg:h-screen lg:w-60 lg:flex-col lg:items-stretch lg:overflow-y-auto lg:border-b-0 lg:border-r transition-colors duration-200">
      {/* Brand */}
      <div className="px-4 py-2 lg:px-5 lg:py-6 lg:border-b border-csi-border">
        <div className="flex items-center space-x-3">
          <div className="csi-module w-10 h-10 rounded-xl bg-csi-purple flex items-center justify-center font-extrabold text-base text-white shadow-lg shadow-csi-purple/30">
            CSI
          </div>
          <div>
            <Link href="/" className="font-extrabold text-base text-white hover:text-csi-purpleLight transition">
              CSI Operations
            </Link>
            <p className="hidden lg:block text-xs text-csi-textDim uppercase tracking-wider font-semibold">Student Chapter</p>
          </div>
        </div>
      </div>

      {/* Nav Links */}
      <nav className="order-last col-span-3 grid grid-cols-3 gap-1 px-3 pb-2 lg:order-none lg:block lg:flex-1 lg:space-y-1.5 lg:py-5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href + "/"));
          return (
            <Link
              key={item.name}
              href={item.href}
              aria-current={isActive ? "location" : undefined}
              className={`flex min-h-11 items-center justify-center gap-1 px-1 py-2 rounded-xl text-sm lg:justify-start lg:gap-3 lg:px-3.5 lg:py-3 lg:text-[18px] font-bold transition-all ${
                isActive
                  ? "bg-csi-purple text-white shadow-lg shadow-csi-purple/25"
                  : "text-csi-textMuted hover:bg-csi-surfaceLight hover:text-white"
              }`}
            >
              <motion.span className="inline-flex" animate={{ y: isActive && !reduceMotion ? -1 : 0 }} transition={{ duration: reduceMotion ? 0 : 0.15 }}>
                <Icon size={21} weight={isActive ? "fill" : "duotone"} />
              </motion.span>
              <span>{item.name}</span>
            </Link>
          );
        })}
      </nav>

      {/* Theme Switcher */}
      <div className="lg:px-4 lg:py-3 lg:border-t border-csi-border">
        <button
          onClick={toggleTheme}
          type="button"
          aria-label="Toggle dark/light theme"
          className="min-h-11 min-w-11 flex items-center justify-center lg:w-full lg:justify-between lg:px-3 lg:py-2 rounded-xl bg-csi-surface hover:bg-csi-surfaceLight text-csi-text transition text-xs font-bold border border-csi-border shadow-sm group"
        >
          <div className="flex items-center gap-2">
            {theme === "light" ? (
              <Sun className="w-4 h-4 text-amber-500 transition-transform group-hover:rotate-45" />
            ) : (
              <Moon className="w-4 h-4 text-purple-400 transition-transform group-hover:-rotate-12" />
            )}
            <span className="hidden lg:inline text-xs font-semibold">
              {theme === "light" ? "Light Mode" : "Dark Mode"}
            </span>
          </div>
          <span className="hidden lg:inline text-[10px] px-2 py-0.5 rounded-full font-bold bg-purple-500/20 text-purple-300">
            Switch
          </span>
        </button>
      </div>

      {/* Sign Out & Footer */}
      <div className="pl-2 pr-4 lg:px-4 lg:py-3 lg:border-t border-csi-border lg:space-y-2.5">
        <button
          onClick={handleLogout}
          aria-label="Sign out"
          type="button"
          className="min-h-11 min-w-11 lg:w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 text-xs font-bold transition"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">Sign Out</span>
        </button>
        <p className="hidden lg:block text-xs text-csi-textDim font-mono px-1">CSI Operations v1.2</p>
      </div>
    </aside>
  );
}
