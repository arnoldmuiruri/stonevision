"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";

const NAV = [
  { href: "/admin/leads", label: "Leads" },
  { href: "/admin/materials", label: "Materials" },
];

export function AdminNav() {
  const pathname = usePathname();

  return (
    <aside className="w-52 shrink-0 border-r border-stone-200 bg-white flex flex-col min-h-screen">
      <div className="px-5 py-5 border-b border-stone-100">
        <span className="text-base font-bold text-stone-800">
          Stone<span className="text-stone-400">Vision</span>
        </span>
        <span className="block text-xs text-stone-400 mt-0.5">Admin</span>
      </div>

      <nav className="flex-1 px-3 py-4 flex flex-col gap-0.5">
        {NAV.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            className={[
              "px-3 py-2 rounded-lg text-sm font-medium transition-colors",
              pathname.startsWith(href)
                ? "bg-stone-100 text-stone-800"
                : "text-stone-500 hover:bg-stone-50 hover:text-stone-700",
            ].join(" ")}
          >
            {label}
          </Link>
        ))}
      </nav>

      <div className="px-3 py-4 border-t border-stone-100">
        <button
          onClick={() => signOut({ callbackUrl: "/admin/login" })}
          className="w-full px-3 py-2 text-sm text-stone-400 hover:text-stone-600 text-left rounded-lg hover:bg-stone-50 transition-colors"
        >
          Sign out
        </button>
      </div>
    </aside>
  );
}
