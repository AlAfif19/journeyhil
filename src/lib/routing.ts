import type { ThemeKey } from "../data/journey";

export type AppRoute = { kind: "theme"; theme: ThemeKey } | { kind: "planner" } | { kind: "not-found" };

export function resolveRoute(pathname: string): AppRoute {
  if (pathname === "/" || pathname === "") return { kind: "theme", theme: "magical" };
  if (pathname === "/planner" || pathname === "/planner/") return { kind: "planner" };
  if (pathname === "/theme/magical") return { kind: "theme", theme: "magical" };
  if (pathname === "/theme/pixel") return { kind: "theme", theme: "pixel" };
  if (pathname === "/theme/scrapbook") return { kind: "theme", theme: "scrapbook" };
  return { kind: "not-found" };
}
