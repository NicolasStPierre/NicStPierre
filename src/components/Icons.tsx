import type { ReactNode } from "react";

const base = { width: 24, height: 24, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, "aria-hidden": true } as const;
const Svg = ({ children, round = true, size = 24, sw = 2 }: { children: ReactNode; round?: boolean; size?: number; sw?: number }) => (
  <svg {...base} width={size} height={size} strokeWidth={sw} strokeLinecap={round ? "round" : undefined} strokeLinejoin="round">{children}</svg>
);

export const IconHome = () => <Svg><path d="M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></Svg>;
export const IconBookmark = () => <Svg><path d="M6 3h12v18l-6-4-6 4z" /></Svg>;
export const IconBarcode = ({ size = 24 }: { size?: number }) => <Svg size={size}><path d="M4 5v14M8 5v14M12 5v14M15 5v14M20 5v14" /></Svg>;
export const IconBars = () => <Svg><path d="M5 21V10M12 21V4M19 21v-8" /></Svg>;
export const IconFeed = () => <Svg><path d="M4 5h16v11H9l-5 4z" /></Svg>;
export const IconBack = () => <Svg size={22} sw={2.4}><path d="M15 5l-7 7 7 7" /></Svg>;
export const IconNext = ({ color = "currentColor" }: { color?: string }) => <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M9 5l7 7-7 7" /></svg>;
export const IconSearch = () => <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#cfcbd0" strokeWidth="2.2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>;
export const IconShuffle = () => <Svg size={20} sw={2.2}><path d="M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3M18 14l3 3-3 3" /></Svg>;
export const IconHeart = ({ filled }: { filled: boolean }) => <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill={filled ? "#ff7a33" : "none"} stroke="#ffffff" strokeWidth="2" strokeLinejoin="round"><path d="M12 21s-8-5.3-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.7-8 11-8 11z" /></svg>;
