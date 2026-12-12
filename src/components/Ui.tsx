import Link from "next/link";
import type { ReactNode } from "react";
import { IconBack } from "./Icons";

export const Pill = ({ children, className = "bg-white text-encre" }: { children: ReactNode; className?: string }) => (
  <span className={`inline-block rounded-full px-2.5 py-[5px] text-xs font-bold ${className}`}>{children}</span>
);

export const BackHeader = ({ href, label, ariaLabel, children }: { href: string; label?: string; ariaLabel: string; children?: ReactNode }) => (
  <div className="flex items-center justify-between px-5 lg:px-0 py-3">
    <Link href={href} aria-label={ariaLabel} className="flex size-11 items-center justify-center rounded-full bg-carte"><IconBack /></Link>
    {children ?? <div className="text-[13px] font-semibold uppercase tracking-[.1em] text-doux">{label}</div>}
    <div className="w-11" />
  </div>
);

export const Title = ({ children }: { children: ReactNode }) => (
  <h1 className="mx-5 lg:mx-0 mt-3 mb-0 font-display text-5xl font-normal uppercase leading-none">{children}</h1>
);

export const BtnPrimary = ({ href, children, className = "bg-orange" }: { href: string; children: ReactNode; className?: string }) => (
  <Link href={href} className={`flex min-h-[52px] items-center justify-center rounded-full text-[17px] font-bold text-encre ${className}`}>{children}</Link>
);

export const BtnGhost = ({ href, children }: { href: string; children: ReactNode }) => (
  <Link href={href} className="flex min-h-12 items-center justify-center rounded-full border-2 border-trait text-base font-semibold">{children}</Link>
);

export const Row = ({ k, v }: { k: string; v: ReactNode }) => (
  <div className="flex justify-between gap-4 text-base"><span className="text-doux">{k}</span><span className="text-right font-semibold">{v}</span></div>
);
