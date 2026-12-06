import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;

const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.4,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

/** The brand mark: a two-leaf seedling. */
export function Seedling(p: P) {
  return (
    <svg {...base} {...p}>
      <path d="M12 21v-9" />
      <path d="M12 13c0-3.6-2.6-6.2-6.8-6.2C5.2 10.7 7.9 13 12 13Z" />
      <path d="M12 10.6c0-3.2 2.4-5.4 6.4-5.4 0 3.5-2.4 5.4-6.4 5.4Z" />
    </svg>
  );
}

export function Arrow(p: P) {
  return (
    <svg {...base} {...p}>
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

export function ArrowDown(p: P) {
  return (
    <svg {...base} {...p}>
      <path d="M12 5v14" />
      <path d="m6 13 6 6 6-6" />
    </svg>
  );
}

const paths: Record<string, React.ReactNode> = {
  infinity: <path d="M6.5 16C4.3 16 2.5 14.2 2.5 12S4.3 8 6.5 8c4.2 0 6.8 8 11 8 2.2 0 4-1.8 4-4s-1.8-4-4-4c-4.2 0-6.8 8-11 8Z" />,
  bird: (
    <>
      <path d="M3 15.5c3.2.2 5.4-1 7.2-3.9 1.4-2.3 3.2-3.4 5.6-3.4 1.4 0 2.5.5 3.3 1.5L21.5 9l-1.9 1.6c.1 4.2-3 7.9-8.4 7.9-3 0-5.5-1-8.2-3Z" />
      <path d="M10.5 14.8c1.8-.2 3.3-1.2 4.3-3" />
      <circle cx="16.6" cy="10.4" r="0.5" fill="currentColor" stroke="none" />
    </>
  ),
  heart: <path d="M12 20s-7.2-4.5-7.2-10.2A4.1 4.1 0 0 1 12 7.2a4.1 4.1 0 0 1 7.2 2.6C19.2 15.5 12 20 12 20Z" />,
  sprout: (
    <>
      <path d="M12 21v-9" />
      <path d="M12 13c0-3.6-2.6-6.2-6.8-6.2C5.2 10.7 7.9 13 12 13Z" />
      <path d="M12 10.6c0-3.2 2.4-5.4 6.4-5.4 0 3.5-2.4 5.4-6.4 5.4Z" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s-6.6-5.7-6.6-11.2a6.6 6.6 0 0 1 13.2 0C18.6 15.3 12 21 12 21Z" />
      <circle cx="12" cy="9.8" r="2.3" />
    </>
  ),
};

export function StoryIcon({ name, ...p }: P & { name: string }) {
  return (
    <svg {...base} {...p}>
      {paths[name] ?? paths.sprout}
    </svg>
  );
}
