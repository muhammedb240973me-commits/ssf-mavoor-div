export default function KineticBackdrop() {
  const words = Array.from({ length: 8 }, (_, i) => i);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
    >
      {/* Soft green & lime radial aura mimicking the poster center */}
      <div className="absolute top-[28%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] sm:w-[700px] sm:h-[700px] rounded-full bg-[radial-gradient(circle,rgba(198,224,35,0.55)_0%,rgba(47,143,54,0.34)_45%,rgba(238,242,233,0)_74%)] blur-2xl" />

      {/* Left vertical scrolling "Prompting" ribbon */}
      <div className="hidden sm:flex fixed left-1 md:left-4 top-0 h-screen w-16 md:w-24 overflow-hidden flex-col items-center">
        <div className="animate-marquee-up flex flex-col items-center gap-12 whitespace-nowrap">
          {words.map((i) => (
            <span
              key={`l-${i}`}
              className="[writing-mode:vertical-rl] rotate-180 font-display text-5xl md:text-7xl font-extrabold tracking-tight text-white/75 drop-shadow-[0_1px_1px_rgba(0,0,0,0.03)]"
            >
              Prompting the soul
            </span>
          ))}
        </div>
      </div>

      {/* Right vertical scrolling "Prompting" ribbon */}
      <div className="hidden sm:flex fixed right-1 md:right-4 top-0 h-screen w-16 md:w-24 overflow-hidden flex-col items-center">
        <div className="animate-marquee-down flex flex-col items-center gap-12 whitespace-nowrap">
          {words.map((i) => (
            <span
              key={`r-${i}`}
              className="[writing-mode:vertical-rl] font-display text-5xl md:text-7xl font-extrabold tracking-tight text-white/75 drop-shadow-[0_1px_1px_rgba(0,0,0,0.03)]"
            >
              Prompting the soul
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}