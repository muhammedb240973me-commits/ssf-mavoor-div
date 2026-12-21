import { type FormEvent, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { EVENT_INFO, SECTORS, DESIGNATIONS } from "../lib/eventData";
import KineticBackdrop from "../components/KineticBackdrop";
import {
  ArrowDown,
  UserPlus,
  QrCode,
  Smartphone,
  AlertCircle,
  Loader2,
  Mail,
  ArrowRight,
  MapPin,
  Clock,
  Calendar,
} from "lucide-react";

export default function HomePage() {
  const navigate = useNavigate();
  const cardRef = useRef<HTMLElement | null>(null);

  const [activeTab, setActiveTab] = useState<"register" | "lookup">("register");

  // Registration fields
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [sector, setSector] = useState("");
  const [designation, setDesignation] = useState(DESIGNATIONS[0]);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [existingPassId, setExistingPassId] = useState<string | null>(null);

  // Lookup fields
  const [lookupMobile, setLookupMobile] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState("");

  const scrollToCard = (tab: "register" | "lookup") => {
    setActiveTab(tab);
    cardRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setFormError("");
    setExistingPassId(null);

    const cleanName = name.trim();
    const cleanMobile = mobile.replace(/\D/g, "").slice(-10);

    if (!cleanName || cleanMobile.length !== 10 || !sector || !designation) {
      setFormError(
        "Please enter your Name, 10-digit Mobile Number, Sector, and Designation."
      );
      return;
    }

    setSubmitting(true);
    try {
      const { data: existing } = await supabase
        .from("delegates")
        .select("id, name")
        .eq("mobile", cleanMobile)
        .maybeSingle();

      if (existing) {
        setFormError(
          `Mobile number ${cleanMobile} is already registered (${existing.name}).`
        );
        setExistingPassId(existing.id);
        return;
      }

      const randomTag = Math.random().toString(36).substring(2, 6).toUpperCase();
      const passId = `PTS-${cleanMobile.slice(-4)}-${randomTag}`;

      const { data: inserted, error } = await supabase
        .from("delegates")
        .insert({
          name: cleanName,
          mobile: cleanMobile,
          pass_id: passId,
          sector,
          designation,
        })
        .select("id")
        .single();

      if (error) {
        if (error.code === "23505") {
          const { data: dup } = await supabase
            .from("delegates")
            .select("id, name")
            .eq("mobile", cleanMobile)
            .maybeSingle();
          if (dup) {
            setFormError(
              `Mobile number ${cleanMobile} is already registered (${dup.name}).`
            );
            setExistingPassId(dup.id);
            return;
          }
        }
        throw error;
      }

      navigate(`/pass/${inserted.id}`);
    } catch (err) {
      console.error("Registration error:", err);
      setFormError("Unable to complete registration. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = async (e: FormEvent) => {
    e.preventDefault();
    setLookupError("");

    const cleanMobile = lookupMobile.replace(/\D/g, "").slice(-10);
    if (cleanMobile.length !== 10) {
      setLookupError("Please enter a valid 10-digit mobile number.");
      return;
    }

    setLookupLoading(true);
    try {
      const { data, error } = await supabase
        .from("delegates")
        .select("id")
        .eq("mobile", cleanMobile)
        .maybeSingle();

      if (error) throw error;

      if (data?.id) {
        navigate(`/pass/${data.id}`);
      } else {
        setMobile(cleanMobile);
        setActiveTab("register");
        setFormError(
          "No ticket found for this number. Please complete your registration below."
        );
      }
    } catch {
      setLookupError("Network error. Please try again.");
    } finally {
      setLookupLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-summit-grid text-[#F4F7F5] relative overflow-x-hidden selection:bg-[#34D399]/30 selection:text-white">
      <KineticBackdrop />

      {/* First Full Viewport Hero */}
      <section className="relative z-10 min-h-[100dvh] flex flex-col justify-between px-5 sm:px-8 py-5 sm:py-7 max-w-5xl mx-auto">
        {/* Minimal Frosted Header */}
        <header className="flex items-center justify-between gap-3">
          <div className="inline-flex items-baseline gap-2 rounded-full border border-white/10 bg-white/[0.04] backdrop-blur-md px-3.5 py-1.5">
            <span className="font-cooper text-sm sm:text-base text-[#BEF264]">
              {EVENT_INFO.orgShort}
            </span>
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-white/85">
              {EVENT_INFO.divisionName}
            </span>
          </div>

          <a
            href={EVENT_INFO.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Follow @${EVENT_INFO.instagramHandle} on Instagram`}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] hover:bg-white/[0.09] hover:border-emerald-400/35 backdrop-blur-md px-3 py-1.5 text-xs font-medium text-white/75 hover:text-white transition"
          >
            <svg
              className="h-3.5 w-3.5 text-[#34D399] shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
              <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
            </svg>
            <span className="hidden sm:inline">@{EVENT_INFO.instagramHandle}</span>
          </a>
        </header>

        {/* Centered Editorial Title Lockup */}
        <div className="my-auto py-8 flex flex-col items-center text-center">
          {/* Live Pill */}
          <div className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/[0.08] px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#A7F3D0] mb-6">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#BEF264] opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#BEF264]" />
            </span>
            <span>Delegate Registration Open</span>
          </div>

          {/* Sleek Gradient Typography (No heart, no heavy strokes) */}
          <h1
            className="animate-fade-up font-display tracking-[-0.035em] leading-[0.94] select-none"
            style={{ animationDelay: "80ms" }}
          >
            <span className="block text-[3.1rem] sm:text-[5rem] lg:text-[5.8rem] font-bold text-[#F4F7F5]">
              {EVENT_INFO.titleLine1}
            </span>
            <span className="animate-gradient-flow block text-[2.85rem] sm:text-[4.65rem] lg:text-[5.45rem] font-extrabold bg-gradient-to-r from-[#34D399] via-[#BEF264] to-[#6EE7B7] bg-clip-text text-transparent pb-1.5">
              {EVENT_INFO.titleLine2} {EVENT_INFO.titleLine3}
            </span>
          </h1>

          {/* Subtitle hairline */}
          <p
            className="animate-fade-up mt-3 max-w-md text-xs sm:text-sm font-medium text-[#94ABA0] leading-relaxed"
            style={{ animationDelay: "160ms" }}
          >
            Reserve your seat and download your personal QR entry pass for{" "}
            <span className="text-white/90">
              the program
            </span>
            .
          </p>

          {/* Clean Glass Event Meta Strip */}
          <div
            className="animate-fade-up mt-7 w-full max-w-lg rounded-2xl border border-white/10 bg-[#0B1712]/70 backdrop-blur-xl grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-white/10 overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.45)]"
            style={{ animationDelay: "240ms" }}
          >
            <div className="flex items-center justify-center gap-2 px-4 py-3 text-xs sm:text-[13px] font-semibold text-white">
              <Calendar className="h-4 w-4 text-[#BEF264] shrink-0" />
              <span>
                {EVENT_INFO.dateDay} {EVENT_INFO.dateMonth}, {EVENT_INFO.weekday}
              </span>
            </div>

            <div className="flex items-center justify-center gap-2 px-4 py-3 text-xs sm:text-[13px] font-semibold text-white">
              <Clock className="h-4 w-4 text-[#34D399] shrink-0" />
              <span>{EVENT_INFO.time}</span>
            </div>

            <div className="flex items-center justify-center gap-2 px-4 py-3 text-xs sm:text-[13px] font-semibold text-[#DCFCE7]">
              <MapPin className="h-4 w-4 text-[#BEF264] shrink-0" />
              <span>{EVENT_INFO.venue}</span>
            </div>
          </div>

          {/* Refined CTAs */}
          <div
            className="animate-fade-up mt-7 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 w-full max-w-sm sm:max-w-none"
            style={{ animationDelay: "320ms" }}
          >
            <button
              type="button"
              onClick={() => scrollToCard("register")}
              className="btn-shimmer inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#10B981] via-[#34D399] to-[#A3E635] hover:brightness-105 active:scale-[0.985] text-[#05110C] font-bold text-sm px-7 py-3.5 shadow-[0_12px_32px_rgba(16,185,129,0.28)] transition cursor-pointer"
            >
              <UserPlus className="h-4 w-4" />
              <span>Register &amp; Get Pass</span>
              <ArrowDown className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => scrollToCard("lookup")}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.09] hover:border-emerald-400/40 backdrop-blur-md text-white font-semibold text-sm px-6 py-3.5 transition cursor-pointer"
            >
              <QrCode className="h-4 w-4 text-[#BEF264]" />
              <span>Get Saved Ticket</span>
            </button>
          </div>
        </div>

        {/* Subtle Bottom Scroll Cue */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => scrollToCard("register")}
            className="text-[11px] font-medium uppercase tracking-[0.22em] text-white/35 hover:text-[#BEF264] transition cursor-pointer"
          >
            Scroll to register
          </button>
        </div>
      </section>

      {/* Hairline Divider */}
      <div className="relative z-10 max-w-5xl mx-auto px-5">
        <div className="h-px bg-gradient-to-r from-transparent via-emerald-400/35 to-transparent" />
      </div>

      {/* Registration & Existing Ticket Lookup Section */}
      <section
        ref={cardRef}
        className="relative z-10 px-4 sm:px-6 py-16 sm:py-24"
      >
        <div className="max-w-lg mx-auto rounded-3xl border border-white/10 bg-[#0B1712]/80 backdrop-blur-xl shadow-[0_30px_80px_rgba(0,0,0,0.6)] overflow-hidden">
          {/* Top Emerald-Lime Hairline */}
          <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#34D399] to-transparent" />

          {/* Recessed Pill Tab Switcher */}
          <div className="p-4 sm:p-5 pb-0">
            <div className="grid grid-cols-2 gap-1 rounded-2xl bg-black/35 p-1 border border-white/[0.06]">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("register");
                  setLookupError("");
                }}
                className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs sm:text-sm font-semibold transition cursor-pointer ${
                  activeTab === "register"
                    ? "bg-gradient-to-r from-[#10B981]/25 to-[#A3E635]/20 text-[#ECFCCB] border border-emerald-400/30 shadow-sm"
                    : "text-white/55 hover:text-white/85 border border-transparent"
                }`}
              >
                <UserPlus className="h-4 w-4" />
                <span>New Registration</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab("lookup");
                  setFormError("");
                  setExistingPassId(null);
                }}
                className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs sm:text-sm font-semibold transition cursor-pointer ${
                  activeTab === "lookup"
                    ? "bg-gradient-to-r from-[#10B981]/25 to-[#A3E635]/20 text-[#ECFCCB] border border-emerald-400/30 shadow-sm"
                    : "text-white/55 hover:text-white/85 border border-transparent"
                }`}
              >
                <QrCode className="h-4 w-4" />
                <span>Get My Ticket</span>
              </button>
            </div>
          </div>

          <div className="p-6 sm:p-8">
            {activeTab === "register" ? (
              <form onSubmit={handleRegister} className="space-y-4">
                <div className="mb-5">
                  <h2 className="font-display text-2xl font-bold tracking-tight text-white">
                    Delegate Registration
                  </h2>
                  <p className="text-xs sm:text-sm text-[#8FA69B] mt-1">
                    Enter your details to generate your unique QR entry ticket.
                  </p>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9EB5AA] mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full rounded-xl border border-white/10 bg-black/35 px-4 py-3 text-sm text-white placeholder:text-white/30 focus:border-[#34D399]/70 focus:ring-2 focus:ring-[#34D399]/20 focus:outline-none transition"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9EB5AA] mb-1.5">
                    Mobile Number
                  </label>
                  <div className="relative flex items-center">
                    <span className="absolute left-3.5 text-sm font-semibold text-[#34D399] select-none">
                      +91
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      required
                      value={mobile}
                      onChange={(e) => {
                        setMobile(e.target.value.replace(/\D/g, "").slice(0, 10));
                        if (formError) setFormError("");
                        if (existingPassId) setExistingPassId(null);
                      }}
                      placeholder="10-digit mobile number"
                      className="w-full rounded-xl border border-white/10 bg-black/35 pl-12 pr-4 py-3 text-sm font-medium tracking-wider text-white placeholder:text-white/30 placeholder:tracking-normal focus:border-[#34D399]/70 focus:ring-2 focus:ring-[#34D399]/20 focus:outline-none transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9EB5AA] mb-1.5">
                    Sector
                  </label>
                  <select
                    required
                    value={sector}
                    onChange={(e) => setSector(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-black/35 px-4 py-3 text-sm text-white focus:border-[#34D399]/70 focus:ring-2 focus:ring-[#34D399]/20 focus:outline-none transition"
                  >
                    <option
                      value=""
                      disabled
                      className="bg-[#0B1712] text-white/50"
                    >
                      Select your Sector
                    </option>
                    {SECTORS.map((sec) => (
                      <option
                        key={sec}
                        value={sec}
                        className="bg-[#0B1712] text-[#F4F7F5]"
                      >
                        {sec}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9EB5AA] mb-1.5">
                    Designation
                  </label>
                  <select
                    required
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-black/35 px-4 py-3 text-sm text-white focus:border-[#34D399]/70 focus:ring-2 focus:ring-[#34D399]/20 focus:outline-none transition"
                  >
                    {DESIGNATIONS.map((des) => (
                      <option
                        key={des}
                        value={des}
                        className="bg-[#0B1712] text-[#F4F7F5]"
                      >
                        {des}
                      </option>
                    ))}
                  </select>
                </div>

                {formError && (
                  <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-3.5 text-xs sm:text-sm text-rose-100 space-y-2.5">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="h-4 w-4 text-rose-300 shrink-0 mt-0.5" />
                      <span>{formError}</span>
                    </div>
                    {existingPassId && (
                      <button
                        type="button"
                        onClick={() => navigate(`/pass/${existingPassId}`)}
                        className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-white py-2 text-xs font-semibold transition cursor-pointer"
                      >
                        <span>Open My Existing QR Pass</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-shimmer w-full mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#10B981] via-[#34D399] to-[#A3E635] hover:brightness-105 disabled:opacity-60 text-[#05110C] font-bold py-3.5 text-sm shadow-[0_10px_28px_rgba(16,185,129,0.24)] transition cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Generating QR Ticket...</span>
                    </>
                  ) : (
                    <>
                      <QrCode className="h-4 w-4" />
                      <span>Register &amp; Get QR Pass</span>
                    </>
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleLookup} className="space-y-4">
                <div className="mb-5">
                  <div className="h-11 w-11 rounded-2xl bg-emerald-400/10 border border-emerald-400/25 flex items-center justify-center text-[#BEF264] mb-3.5">
                    <Smartphone className="h-5 w-5" />
                  </div>
                  <h2 className="font-display text-2xl font-bold tracking-tight text-white">
                    Retrieve Your Ticket
                  </h2>
                  <p className="text-xs sm:text-sm text-[#8FA69B] mt-1">
                    Enter your registered mobile number to view and download your
                    QR pass.
                  </p>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9EB5AA] mb-1.5">
                    Registered Mobile Number
                  </label>
                  <div className="relative flex items-center">
                    <span className="absolute left-3.5 text-sm font-semibold text-[#34D399] select-none">
                      +91
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      required
                      value={lookupMobile}
                      onChange={(e) => {
                        setLookupMobile(
                          e.target.value.replace(/\D/g, "").slice(0, 10)
                        );
                        if (lookupError) setLookupError("");
                      }}
                      placeholder="10-digit mobile number"
                      className="w-full rounded-xl border border-white/10 bg-black/35 pl-12 pr-4 py-3 text-sm font-medium tracking-wider text-white placeholder:text-white/30 placeholder:tracking-normal focus:border-[#34D399]/70 focus:ring-2 focus:ring-[#34D399]/20 focus:outline-none transition"
                    />
                  </div>
                </div>

                {lookupError && (
                  <div className="flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-xs sm:text-sm text-rose-100">
                    <AlertCircle className="h-4 w-4 text-rose-300 shrink-0 mt-0.5" />
                    <span>{lookupError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={lookupLoading}
                  className="btn-shimmer w-full mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#10B981] via-[#34D399] to-[#A3E635] hover:brightness-105 disabled:opacity-60 text-[#05110C] font-bold py-3.5 text-sm shadow-[0_10px_28px_rgba(16,185,129,0.24)] transition cursor-pointer"
                >
                  {lookupLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Finding Pass...</span>
                    </>
                  ) : (
                    <>
                      <QrCode className="h-4 w-4" />
                      <span>Open My Ticket</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Clean Minimal Footer */}
      <footer className="relative z-10 border-t border-white/[0.08] py-7 px-5 sm:px-8">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#8FA69B]">
          <div className="flex items-baseline gap-2">
            <span className="font-cooper text-sm text-[#BEF264]">
              {EVENT_INFO.orgShort}
            </span>
            <span className="font-semibold uppercase tracking-[0.12em] text-white/80">
              {EVENT_INFO.divisionName}
            </span>
          </div>

          <a
            href={`mailto:${EVENT_INFO.email}`}
            className="inline-flex items-center gap-1.5 hover:text-white transition"
          >
            <Mail className="h-3.5 w-3.5 text-[#34D399] shrink-0" />
            <span>{EVENT_INFO.email}</span>
          </a>
        </div>
      </footer>
    </div>
  );
}