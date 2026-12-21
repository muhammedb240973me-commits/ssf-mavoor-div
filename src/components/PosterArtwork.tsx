interface PosterArtworkProps {
  className?: string;
  variant?: "hero" | "ticket";
}

export default function PosterArtwork({
  className = "w-44 h-44 sm:w-64 sm:h-64",
  variant = "hero",
}: PosterArtworkProps) {
  if (variant === "ticket") {
    return (
      <div
        className={`relative flex items-center justify-center rounded-2xl border-[2.5px] border-[#141A13] bg-[#F4EC1B] shadow-[3px_3px_0_#141A13] p-1.5 select-none ${className}`}
        aria-hidden="true"
      >
        <img
          src="/heart.png"
          alt=""
          draggable={false}
          className="w-full h-full object-contain pointer-events-none"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex items-center justify-center select-none ${className}`}
      aria-hidden="true"
    >
      {/* Offset crimson & yellow backing plates */}
      <div className="absolute inset-2 -rotate-3 rounded-[2rem] border-[3px] border-[#141A13] bg-[#D90D1E]" />
      <div className="relative w-full h-full rounded-[2rem] border-[3px] border-[#141A13] bg-[radial-gradient(circle_at_35%_30%,#b8e635_0%,#2f8f36_68%,#174c1e_100%)] shadow-[7px_7px_0_#141A13] p-3 sm:p-4 flex items-center justify-center overflow-visible">
        {/* Corner print registration ticks */}
        <span className="absolute top-3 left-3 h-2.5 w-2.5 rounded-full bg-[#F4EC1B] border-2 border-[#141A13]" />
        <span className="absolute top-3 right-3 h-2.5 w-2.5 rounded-full bg-[#F4EC1B] border-2 border-[#141A13]" />
        <span className="absolute bottom-3 left-3 h-2.5 w-2.5 rounded-full bg-[#F4EC1B] border-2 border-[#141A13]" />
        <span className="absolute bottom-3 right-3 h-2.5 w-2.5 rounded-full bg-[#F4EC1B] border-2 border-[#141A13]" />

        <img
          src="/heart.png"
          alt=""
          draggable={false}
          className="relative w-[108%] h-[108%] object-contain animate-soul-pulse drop-shadow-[0_10px_14px_rgba(20,26,19,0.4)] pointer-events-none"
        />

        {/* Sticker badge */}
        <span className="absolute -bottom-3 -right-2 rotate-3 rounded-lg border-[2.5px] border-[#141A13] bg-[#F4EC1B] px-2.5 py-0.5 text-[10px] sm:text-xs font-black uppercase tracking-wider text-[#141A13] shadow-[3px_3px_0_#141A13]">
          2026 Edition
        </span>
      </div>
    </div>
  );
}