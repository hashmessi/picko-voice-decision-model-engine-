"use client";

export function KolamCorner({
  position = "tl",
  className = "",
}: {
  position?: "tl" | "tr" | "bl" | "br";
  className?: string;
}) {
  const rotation =
    position === "tl"
      ? "rotate-0"
      : position === "tr"
        ? "rotate-90"
        : position === "br"
          ? "rotate-180"
          : "-rotate-90";

  const pulli = [
    [12, 12],
    [26, 12],
    [40, 12],
    [54, 12],
    [12, 26],
    [26, 26],
    [40, 26],
    [12, 40],
    [26, 40],
    [12, 54],
  ];

  return (
    <svg
      viewBox="0 0 96 96"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${rotation} ${className}`}
    >
      {/* Intricate South Indian sikku kolam loops & lotus corner filigree */}
      <path
        d="M6 6L76 6C64 16 52 16 44 8C34 20 20 34 8 44C16 52 16 64 6 76Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        opacity="0.7"
      />
      <path
        d="M12 12C28 12 40 20 40 32C40 40 32 40 24 34C18 30 12 22 12 12Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M12 12C12 28 20 40 32 40C40 40 40 32 34 24C30 18 22 12 12 12Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M18 18C38 18 52 28 52 42C52 50 42 52 34 44C26 36 18 28 18 18Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M18 18C18 38 28 52 42 52C50 52 52 42 44 34C36 26 28 18 18 18Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M44 10C58 10 68 18 72 28C60 30 50 22 44 10Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M10 44C10 58 18 68 28 72C30 60 22 50 10 44Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M48 34C56 32 64 38 66 46C58 48 50 42 48 34Z"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <path
        d="M34 48C32 56 38 64 46 66C48 58 42 50 34 48Z"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      {pulli.map(([cx, cy], idx) => (
        <circle key={idx} cx={cx} cy={cy} r={idx === 0 ? 2.6 : 1.7} fill="currentColor" />
      ))}
    </svg>
  );
}

export function KolamHalo({ className = "" }: { className?: string }) {
  const outerPetals = Array.from({ length: 16 }, (_, idx) => idx * 22.5);
  const innerPetals = Array.from({ length: 8 }, (_, idx) => idx * 45);

  return (
    <svg
      viewBox="0 0 460 460"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      <circle cx="230" cy="230" r="218" stroke="currentColor" strokeWidth="1.4" strokeDasharray="5 7" />
      <circle cx="230" cy="230" r="196" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="230" cy="230" r="154" stroke="currentColor" strokeWidth="1.3" />
      <circle cx="230" cy="230" r="112" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 4" />
      {outerPetals.map((deg) => (
        <g key={deg} transform={`rotate(${deg} 230 230)`}>
          <path
            d="M230 16C246 44 246 76 230 100C214 76 214 44 230 16Z"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <circle cx="230" cy="28" r="2.6" fill="currentColor" />
        </g>
      ))}
      {innerPetals.map((deg) => (
        <g key={deg} transform={`rotate(${deg} 230 230)`}>
          <path
            d="M230 78C248 106 248 134 230 154C212 134 212 106 230 78Z"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <circle cx="230" cy="108" r="2.2" fill="currentColor" />
        </g>
      ))}
    </svg>
  );
}

export function KolamArch({ className = "" }: { className?: string }) {
  const crownRays = [-36, -18, 0, 18, 36];

  return (
    <svg
      viewBox="0 0 380 144"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      {/* Full-width ornate Indian temple-kolam arch + side borders */}
      <path
        d="M8 142V66C8 34 38 18 76 20C112 22 140 8 190 4C240 8 268 22 304 20C342 18 372 34 372 66V142"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M20 142V72C20 44 46 30 82 32C118 34 146 20 190 16C234 20 262 34 298 32C334 30 360 44 360 72V142"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray="4 4"
      />
      <path
        d="M34 142V78C34 54 58 44 90 44C122 44 150 32 190 28C230 32 258 44 290 44C322 44 346 54 346 78V142"
        stroke="currentColor"
        strokeWidth="1.3"
        opacity="0.7"
      />
      {/* Top mandala sunburst crown */}
      {crownRays.map((deg) => (
        <g key={deg} transform={`rotate(${deg} 190 42)`}>
          <path
            d="M190 6C200 20 200 32 190 42C180 32 180 20 190 6Z"
            stroke="currentColor"
            strokeWidth="1.7"
            fill="rgba(7,181,59,0.12)"
          />
        </g>
      ))}
      <circle cx="190" cy="24" r="3.5" fill="currentColor" />
      <circle cx="76" cy="20" r="3" fill="currentColor" />
      <circle cx="304" cy="20" r="3" fill="currentColor" />
      <circle cx="46" cy="48" r="2.2" fill="currentColor" />
      <circle cx="334" cy="48" r="2.2" fill="currentColor" />
    </svg>
  );
}
