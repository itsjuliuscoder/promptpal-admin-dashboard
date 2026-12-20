"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { sections, currentSection } from "./sections";

interface SidebarItem {
  label: string;
  path: string;
  icon: React.ReactNode;
}

interface SidebarGroup {
  label: string;
  items: SidebarItem[];
}

const sidebarGroups: SidebarGroup[] = [
  {
    label: "Workspace",
    items: sections.map(({ label, icon: Icon, links }) => ({
      label,
      path: links[0][0],
      icon: <Icon size={18} />,
    })),
  },
];

interface AdminSidebarProps {
  isMobileMenuOpen?: boolean;
  setIsMobileMenuOpen?: (open: boolean) => void;
  isExpanded?: boolean;
  setIsExpanded?: (expanded: boolean) => void;
}

export default function AdminSidebar({
  isMobileMenuOpen = false,
  setIsMobileMenuOpen,
  isExpanded = true,
  setIsExpanded,
}: AdminSidebarProps) {
  const pathname = usePathname();

  return (
    <aside
      className={`flex h-full flex-col overflow-hidden border-r border-[color:var(--admin-border)] bg-[color:var(--admin-bg-elevated)] backdrop-blur-xl transition-all duration-300 ${
        isExpanded ? "w-[17.5rem]" : "w-24"
      } ${isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0`}
    >
      <div className="flex items-center justify-between border-b border-[color:var(--admin-border)] px-4 py-4">
        <Link
          href="/"
          onClick={() => setIsMobileMenuOpen?.(false)}
          className="flex min-w-0 items-center gap-3"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[color:var(--admin-accent)] text-base font-semibold text-white shadow-[0_10px_24px_rgb(122_66_252_/_0.22)]">
            P
          </div>
          {isExpanded ? (
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold uppercase tracking-[0.18em] text-[color:var(--admin-text-faint)]">
                PromptPal
              </p>
              <p className="truncate text-xl font-semibold tracking-[-0.04em] text-[color:var(--admin-text)]">
                Admin
              </p>
            </div>
          ) : null}
        </Link>
        <button
          type="button"
          onClick={() => setIsExpanded?.(!isExpanded)}
          className="hidden min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl border border-[color:var(--admin-border)] bg-[color:var(--admin-panel)] text-[color:var(--admin-text-soft)] transition-colors hover:border-[color:var(--admin-border-strong)] hover:text-[color:var(--admin-text)] focus:outline-none focus:ring-2 focus:ring-[color:var(--admin-accent)] focus:ring-offset-2 focus:ring-offset-[color:var(--admin-bg)] lg:inline-flex"
          aria-label={isExpanded ? "Collapse sidebar" : "Expand sidebar"}
        >
          {isExpanded ? (
            <FiChevronLeft size={18} />
          ) : (
            <FiChevronRight size={18} />
          )}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-5">
        <div className="space-y-6">
          {sidebarGroups.map((group) => (
            <div key={group.label} className="space-y-2">
              {isExpanded ? (
                <p className="px-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-[color:var(--admin-text-faint)]">
                  {group.label}
                </p>
              ) : null}
              <div className="space-y-1">
                {group.items.map((item) => {
                  const isActive =
                    currentSection(pathname)?.label === item.label;
                  return (
                    <Link
                      key={item.path}
                      aria-label={item.label}
                      title={item.label}
                      aria-current={isActive ? "page" : undefined}
                      href={item.path}
                      onClick={() => setIsMobileMenuOpen?.(false)}
                      className={`group flex min-h-[48px] items-center gap-3 rounded-2xl border px-3 py-3 text-sm font-medium transition-all focus:outline-none focus:ring-2 focus:ring-[color:var(--admin-accent)] focus:ring-offset-2 focus:ring-offset-[color:var(--admin-bg)] ${
                        isActive
                          ? "border-[color:var(--admin-border-strong)] bg-[color:var(--admin-accent-soft)] text-[color:var(--admin-accent-strong)] shadow-[0_8px_24px_rgb(122_66_252_/_0.08)]"
                          : "border-transparent text-[color:var(--admin-text-soft)] hover:border-[color:var(--admin-border)] hover:bg-[color:var(--admin-panel)] hover:text-[color:var(--admin-text)]"
                      }`}
                    >
                      <span
                        className={`${isActive ? "text-[color:var(--admin-accent-strong)]" : "text-[color:var(--admin-text-faint)] group-hover:text-[color:var(--admin-text)]"}`}
                      >
                        {item.icon}
                      </span>
                      {isExpanded ? (
                        <span className="truncate">{item.label}</span>
                      ) : null}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
