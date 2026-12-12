export function Logo({ as: Tag = "div", always = false }: { as?: "div" | "h1"; always?: boolean }) {
  return (
    <div className={`flex items-center gap-2.5 ${always ? "" : "lg:hidden"}`}>
      <svg aria-hidden width="32" height="32" viewBox="0 0 56 56">
        <circle cx="28" cy="28" r="26" fill="#ff7a33" />
        <circle cx="28" cy="28" r="17" fill="none" stroke="#0c0910" strokeOpacity=".3" strokeWidth="2" />
        <circle cx="28" cy="28" r="8" fill="#2e2c2f" />
      </svg>
      <Tag className="m-0 font-display text-2xl font-normal uppercase leading-none tracking-[.03em]">Gaston Club</Tag>
    </div>
  );
}
