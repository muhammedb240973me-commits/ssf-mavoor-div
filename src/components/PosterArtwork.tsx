export default function PosterArtwork({
  className = "w-44 h-44 sm:w-60 sm:h-60",
}: {
  className?: string;
}) {
  return (
    <div
      className={`relative flex items-center justify-center select-none ${className}`}
      aria-hidden="true"
    >
      {/* Soft green-lime backlight halo */}
      <div className="absolute inset-5 rounded-full bg-[#B9E22B]/35 blur-2xl animate-pulse" />

      {/* Isolated botanical heart PNG */}
      <img
        src="/heart.png"
        alt=""
        draggable={false}
        className="relative w-full h-full object-contain animate-soul-pulse drop-shadow-[0_14px_26px_rgba(20,56,22,0.34)] pointer-events-none"
      />
    </div>
  );
}