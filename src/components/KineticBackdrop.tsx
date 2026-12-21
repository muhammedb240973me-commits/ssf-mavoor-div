export default function KineticBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
    >
      {/* Drifting ambient aurora orbs */}
      <div className="animate-aurora-a absolute -top-24 left-1/2 -translate-x-1/2 w-[520px] h-[520px] sm:w-[760px] sm:h-[760px] rounded-full bg-[radial-gradient(circle,rgba(16,185,129,0.28)_0%,rgba(52,211,153,0.08)_42%,transparent_72%)] blur-3xl" />

      <div className="animate-aurora-b absolute bottom-[-160px] right-[-80px] w-[420px] h-[420px] sm:w-[620px] sm:h-[620px] rounded-full bg-[radial-gradient(circle,rgba(163,230,53,0.2)_0%,rgba(20,83,45,0.12)_48%,transparent_72%)] blur-3xl" />

      {/* Subtle centered geometric orbital rings */}
      <svg
        viewBox="0 0 800 800"
        className="absolute top-[42%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] sm:w-[760px] sm:h-[760px] opacity-60"
      >
        {/* Static faint guide rings */}
        <circle
          cx="400"
          cy="400"
          r="210"
          fill="none"
          stroke="rgba(163,230,53,0.09)"
          strokeWidth="1"
        />
        <circle
          cx="400"
          cy="400"
          r="300"
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth="1"
        />

        {/* Slowly rotating inner dashed orbit with glowing lime node */}
        <g className="origin-[400px_400px] animate-[spin_42s_linear_infinite]">
          <circle
            cx="400"
            cy="400"
            r="250"
            fill="none"
            stroke="rgba(52,211,153,0.18)"
            strokeWidth="1.2"
            strokeDasharray="10 18"
          />
          <circle cx="400" cy="150" r="3.5" fill="#BEF264" />
          <circle cx="400" cy="150" r="8" fill="rgba(190,242,100,0.25)" />
        </g>

        {/* Counter-rotating outer subtle arc with emerald node */}
        <g className="origin-[400px_400px] animate-[spin_60s_linear_infinite_reverse]">
          <circle
            cx="400"
            cy="400"
            r="345"
            fill="none"
            stroke="rgba(163,230,53,0.16)"
            strokeWidth="1.2"
            strokeDasharray="90 220 40 190"
            strokeLinecap="round"
          />
          <circle cx="745" cy="400" r="3" fill="#34D399" />
          <circle cx="745" cy="400" r="7" fill="rgba(52,211,153,0.22)" />
        </g>
      </svg>

      {/* Vignette edge fade for visual depth */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_38%,rgba(3,7,5,0.72)_100%)]" />
    </div>
  );
}