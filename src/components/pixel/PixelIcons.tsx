export function PixelMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 12 12"
      className={`pixel-art ${className}`}
      aria-hidden="true"
    >
      <rect x="0" y="0" width="12" height="12" fill="#0F172A" />
      <rect x="1" y="1" width="10" height="10" fill="#2563EB" />
      <rect x="1" y="1" width="10" height="2" fill="#60A5FA" />
      <rect x="1" y="9" width="10" height="2" fill="#1E3A8A" />
      {/* Voxel D glyph */}
      <rect x="3" y="3" width="2" height="6" fill="#FFFFFF" />
      <rect x="5" y="3" width="3" height="2" fill="#FFFFFF" />
      <rect x="5" y="7" width="3" height="2" fill="#FFFFFF" />
      <rect x="7" y="4" width="2" height="4" fill="#DBEAFE" />
    </svg>
  );
}

export function PixelScalesIcon({
  className = "h-40 w-40",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`pixel-art pixel-bob ${className}`}
      role="img"
      aria-label="Pixelated scales of justice emblem"
    >
      {/* Top diamond finial */}
      <rect x="11" y="1" width="2" height="2" fill="#38BDF8" />
      <rect x="10" y="3" width="4" height="2" fill="#0F172A" />
      <rect x="11" y="3" width="2" height="1" fill="#60A5FA" />
      {/* Crossbar */}
      <rect x="3" y="5" width="18" height="2" fill="#0F172A" />
      <rect x="4" y="5" width="16" height="1" fill="#2563EB" />
      <rect x="2" y="5" width="2" height="2" fill="#38BDF8" />
      <rect x="20" y="5" width="2" height="2" fill="#38BDF8" />
      {/* Center pillar */}
      <rect x="11" y="5" width="2" height="13" fill="#0F172A" />
      <rect x="11" y="7" width="1" height="11" fill="#60A5FA" />
      {/* Left chains & pan */}
      <rect x="4" y="7" width="1" height="5" fill="#1D4ED8" />
      <rect x="8" y="7" width="1" height="5" fill="#1D4ED8" />
      <rect x="2" y="12" width="9" height="2" fill="#0F172A" />
      <rect x="3" y="12" width="7" height="1" fill="#38BDF8" />
      <rect x="3" y="14" width="7" height="1" fill="#2563EB" />
      <rect x="4" y="15" width="5" height="1" fill="#93C5FD" />
      {/* Right chains & pan */}
      <rect x="15" y="7" width="1" height="5" fill="#1D4ED8" />
      <rect x="19" y="7" width="1" height="5" fill="#1D4ED8" />
      <rect x="13" y="12" width="9" height="2" fill="#0F172A" />
      <rect x="14" y="12" width="7" height="1" fill="#38BDF8" />
      <rect x="14" y="14" width="7" height="1" fill="#2563EB" />
      <rect x="15" y="15" width="5" height="1" fill="#93C5FD" />
      {/* Pedestal base */}
      <rect x="8" y="18" width="8" height="2" fill="#0F172A" />
      <rect x="9" y="18" width="6" height="1" fill="#60A5FA" />
      <rect x="6" y="20" width="12" height="3" fill="#0F172A" />
      <rect x="7" y="20" width="10" height="1" fill="#2563EB" />
      <rect x="7" y="21" width="10" height="1" fill="#93C5FD" />
    </svg>
  );
}

export function PixelBadgeIcon({
  kind,
  className = "h-7 w-7",
}: {
  kind: "bailiff" | "registrar" | "quant" | "investigator";
  className?: string;
}) {
  if (kind === "bailiff") {
    return (
      <svg viewBox="0 0 12 12" className={`pixel-art ${className}`} aria-hidden="true">
        <rect x="2" y="1" width="8" height="10" fill="#0F172A" />
        <rect x="3" y="2" width="6" height="8" fill="#FFFFFF" />
        <rect x="4" y="3" width="4" height="1" fill="#2563EB" />
        <rect x="4" y="5" width="4" height="1" fill="#60A5FA" />
        <rect x="4" y="7" width="3" height="1" fill="#93C5FD" />
      </svg>
    );
  }
  if (kind === "registrar") {
    return (
      <svg viewBox="0 0 12 12" className={`pixel-art ${className}`} aria-hidden="true">
        <rect x="2" y="1" width="8" height="6" fill="#0F172A" />
        <rect x="3" y="7" width="6" height="2" fill="#0F172A" />
        <rect x="4" y="9" width="4" height="2" fill="#0F172A" />
        <rect x="3" y="2" width="6" height="5" fill="#2563EB" />
        <rect x="4" y="7" width="4" height="1" fill="#60A5FA" />
        <rect x="5" y="8" width="2" height="2" fill="#38BDF8" />
        <rect x="4" y="3" width="4" height="2" fill="#FFFFFF" />
      </svg>
    );
  }
  if (kind === "quant") {
    return (
      <svg viewBox="0 0 12 12" className={`pixel-art ${className}`} aria-hidden="true">
        <rect x="1" y="9" width="10" height="2" fill="#0F172A" />
        <rect x="2" y="6" width="2" height="3" fill="#93C5FD" />
        <rect x="5" y="4" width="2" height="5" fill="#38BDF8" />
        <rect x="8" y="1" width="2" height="8" fill="#2563EB" />
        <rect x="8" y="1" width="2" height="1" fill="#0F172A" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 12 12" className={`pixel-art ${className}`} aria-hidden="true">
      <rect x="2" y="1" width="6" height="6" fill="#0F172A" />
      <rect x="3" y="2" width="4" height="4" fill="#DBEAFE" />
      <rect x="3" y="2" width="2" height="2" fill="#FFFFFF" />
      <rect x="7" y="7" width="2" height="2" fill="#2563EB" />
      <rect x="9" y="9" width="2" height="2" fill="#0F172A" />
    </svg>
  );
}
