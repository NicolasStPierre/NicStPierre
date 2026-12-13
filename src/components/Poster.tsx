import Image from "next/image";
import { letter, look, ring } from "@/lib/accent";
import type { Accent } from "@/lib/types";

const TMDB = "https://image.tmdb.org/t/p";

/** Affiche verticale 2:3. Jamais recadrée, jamais couverte de texte. Placeholder tant qu'il n'y a pas d'image TMDB. */
export function Poster({
  title, accent, posterPath, className = "", sizes = "(max-width: 430px) 72vw, 310px", priority,
}: { title: string; accent: Accent; posterPath?: string | null; className?: string; sizes?: string; priority?: boolean }) {
  if (posterPath) {
    return (
      <div className={`relative aspect-[2/3] overflow-hidden bg-encre ${className}`}>
        <Image src={`${TMDB}/w500${posterPath}`} alt={`Affiche de ${title}`} fill sizes={sizes} priority={priority} className="object-contain" />
      </div>
    );
  }
  const c = ring(accent);
  return (
    <div role="img" aria-label={`Affiche de ${title}`} className={`relative aspect-[2/3] overflow-hidden text-white ${className}`} style={{ background: "linear-gradient(165deg,#2a262e 0%,#0c0910 100%)" }}>
      <svg aria-hidden viewBox="0 0 250 375" preserveAspectRatio="xMidYMid meet" className="absolute inset-0 h-full w-full" fill="none">
        <circle cx="125" cy="150" r="90" stroke={c} strokeWidth="3" strokeOpacity=".95" />
        <circle cx="125" cy="150" r="60" stroke="#fff" strokeOpacity=".14" strokeWidth="2" />
        <circle cx="125" cy="150" r="12" fill={c} />
        <text x="125" y="320" textAnchor="middle" fontFamily="Anton, sans-serif" fontSize="110" fill="#fff">{letter(title)}</text>
      </svg>
    </div>
  );
}

/** Image horizontale 16:9 (image de fond TMDB), avec pastille de format. Pas de titre dessous. */
export function Backdrop({
  title, accent, backdropPath, logoPath, format, className = "", letterSize = 76, sizes = "190px",
}: { title: string; accent: Accent; backdropPath?: string | null; logoPath?: string | null; format?: string[]; className?: string; letterSize?: number; sizes?: string }) {
  const l = look(accent);
  return (
    <div className={`relative aspect-video overflow-hidden ${className}`} style={{ background: backdropPath ? "#0c0910" : l.grad, color: l.fg }}>
      {backdropPath ? (
        <Image src={`${TMDB}/w780${backdropPath}`} alt="" fill sizes={sizes} className="object-contain" />
      ) : (
        <div aria-hidden className="absolute bottom-0.5 left-2.5 font-display leading-none" style={{ fontSize: letterSize }}>{letter(title)}</div>
      )}
      {backdropPath && (
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3" style={{ background: "linear-gradient(to top, rgba(12,9,16,.88), transparent)" }} />
      )}
      {backdropPath && (
        <div className="absolute inset-x-3 bottom-2 flex h-[34%] items-end justify-start">
          {logoPath ? (
            <Image src={`${TMDB}/${logoPath.endsWith(".svg") ? "original" : "w300"}${logoPath}`} alt={title} width={300} height={100} sizes="120px" className="max-h-full w-auto max-w-[70%] object-contain object-left-bottom drop-shadow-[0_1px_4px_rgba(0,0,0,.7)]" />
          ) : (
            <span className="line-clamp-2 font-display text-[15px] uppercase leading-[1.05] text-white">{title}</span>
          )}
        </div>
      )}
      {format && format.length > 0 && <span className="absolute left-2 top-2 rounded-full bg-encre px-2 py-[3px] text-[11px] font-bold text-white">{format.map((f) => (f === "4K UHD" ? "4K" : f === "DVD" ? "DVD" : f === "Série" ? "Série" : "BD")).join(" · ")}</span>}
    </div>
  );
}
