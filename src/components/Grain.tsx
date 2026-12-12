export function Grain() {
  return (
    <svg aria-hidden className="pointer-events-none fixed inset-0 z-0 h-full w-full opacity-10">
      <filter id="grain">
        <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter="url(#grain)" />
    </svg>
  );
}
