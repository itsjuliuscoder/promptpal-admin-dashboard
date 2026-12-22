"use client";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  FiGrid,
  FiUsers,
  FiLayers,
  FiBarChart2,
  FiCreditCard,
  FiSettings,
} from "react-icons/fi";

export const sections = [
  { label: "Overview", icon: FiGrid, links: [["/", "Overview"]] },
  { label: "Users", icon: FiUsers, links: [["/users", "Users"]] },
  {
    label: "Product",
    icon: FiLayers,
    links: [
      ["/product", "Usage & controls"],
      ["/prompts", "Prompt Library"],
      ["/content", "Templates & moderation"],
      ["/personal-brain", "Brain operations"],
    ],
  },
  {
    label: "Analytics",
    icon: FiBarChart2,
    links: [
      ["/analytics", "Engagement"],
      ["/refine-chat", "AI usage"],
      ["/extension", "Chrome extension"],
    ],
  },
  {
    label: "Revenue",
    icon: FiCreditCard,
    links: [
      ["/billing", "Billing & plans"],
      ["/credits", "AI credits"],
      ["/earn-claims", "Earn credits claims"],
    ],
  },
  {
    label: "Administration",
    icon: FiSettings,
    links: [
      ["/settings", "Settings"],
      ["/feedback", "Feedback"],
      ["/feature-requests", "Feature requests"],
      ["/seo-pages", "SEO pages"],
      ["/email", "Email"],
      ["/system", "System & security"],
      ["/admins", "Admins"],
    ],
  },
];
export function currentSection(pathname: string) {
  return sections.find((s) =>
    s.links.some(
      ([path]) => path === pathname || pathname.startsWith(path + "/"),
    ),
  );
}
export function SectionLinks() {
  const path = usePathname();
  const section = currentSection(path);
  if (!section || section.links.length < 2) return null;
  return (
    <nav
      aria-label={section.label}
      className="flex flex-wrap gap-2 border-b border-[var(--admin-border)] px-6 py-3"
    >
      {section.links.map(([href, label]) => (
        <Link
          href={href}
          key={href}
          aria-current={path === href ? "page" : undefined}
          className={
            "rounded-xl px-3 py-2 text-sm font-medium " +
            (path === href || path.startsWith(href + "/")
              ? "bg-[var(--admin-accent-soft)] text-[var(--admin-accent-strong)]"
              : "text-[var(--admin-text-soft)] hover:bg-[var(--admin-panel-muted)]")
          }
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
