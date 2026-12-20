import React, { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { EVENT_INFO, SECTORS, DESIGNATIONS } from "../lib/eventData";
import KineticBackdrop from "../components/KineticBackdrop";
import PosterArtwork from "../components/PosterArtwork";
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

  const handleRegister = async (e: React.FormEvent) => {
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
      // Check if already registered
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

  const handleLookup = async (e: React.FormEvent) => {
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
        // Prefill mobile and switch to registration form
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
    <div className="min-h-screen bg-halftone text-[#141A13] relative overflow-x-hidden selection:bg-[#D9EB26] selection:text-[#141A13]">
      <KineticBackdrop />

      {/* First Complete Screen Hero (100dvh on mobile) */}
      <section className="relative z-10 min-h-[100dvh] flex flex-col justify-between px-5 sm:px-8 py-5 max-w-4xl mx-auto">
        {/* Top Bar */}
        <header className="flex items-center justify-between">
          <div className="flex items-baseline gap-1.5 bg-white/75 backdrop-blur-sm border border-[#141A13]/10 px-3 py-1.5 rounded-full shadow-sm">
            <span className="font-cooper text-lg sm:text-xl text-[#141A13]">
              {EVENT_INFO.orgShort}
            </span>
            <span className="text-xs sm:text-sm font-bold uppercase tracking-wide text-[#246E29]">
              {EVENT_INFO.divisionName}
            </span>
          </div>

          <a
            href={EVENT_INFO.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-[#141A13]/80 bg-white/70 backdrop-blur-sm border border-[#141A13]/10 px-3 py-1.5 rounded-full hover:bg-white transition"
          >
            <svg
              className="h-3.5 w-3.5 text-[#D90D1E]"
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
            <span className="hidden xs:inline">@{EVENT_INFO.instagramHandle}</span>
          </a>
        </header>

        {/* Poster Centerpiece & Typographic Title */}
        <div className="my-auto py-4 flex flex-col items-center text-center">
          <PosterArtwork className="w-44 h-44 sm:w-60 sm:h-60 mb-1" />

          {/* "Prompting the soul" Poster-Matched Display Lockup */}
          <h1 className="font-display flex flex-col items-center leading-[0.88] select-none -mt-6 sm:-mt-8 z-10">
            {/* Uses Gilroy-ExtraBold (800) */}
            <span className="text-[2.6rem] sm:text-[4rem] font-extrabold text-[#F4EC1B] [text-shadow:_-2px_-2px_0_#141A13,_2px_-2px_0_#141A13,_-2px_2px_0_#141A13,_2px_2px_0_#141A13,_0_5px_0_rgba(20,26,19,0.28)] tracking-tight">
              {EVENT_INFO.titleLine1}
            </span>

            {/* Uses Gilroy-Bold (700) */}
            <span className="-my-1 sm:-my-2 -rotate-3 inline-block bg-[#D90D1E] text-white text-2xl sm:text-3xl font-bold px-4 py-0.5 rounded-sm shadow-md border-2 border-[#F4EC1B]/80">
              {EVENT_INFO.titleLine2}
            </span>

            {/* Uses Gilroy-Heavy (900) */}
            <span className="text-[4.2rem] sm:text-[6.2rem] font-black text-[#D90D1E] [text-shadow:_3px_3px_0_#F4EC1B,_-1px_-1px_0_#7A0712,_0_8px_20px_rgba(0,0,0,0.16)] tracking-tight leading-[0.9]">
              {EVENT_INFO.titleLine3}
            </span>
          </h1>

          {/* Exact Date Badge + Time + Venue from Poster */}
          <div className="mt-6 flex flex-col items-center gap-2.5">
            <div className="inline-flex items-center gap-2.5 bg-white/85 backdrop-blur-sm border border-[#141A13]/15 px-4 py-2 rounded-2xl shadow-sm">
              <div className="text-right leading-tight">
                <p className="text-[11px] font-bold text-[#141A13]/70">
                  {EVENT_INFO.dateYear}
                </p>
                <p className="text-sm font-extrabold text-[#141A13]">
                  {EVENT_INFO.dateMonth}
                </p>
              </div>

              <span className="bg-[#D90D1E] text-white font-display font-extrabold text-2xl sm:text-3xl px-3 py-1 rounded-xl leading-none shadow-sm">
                {EVENT_INFO.dateDay}
              </span>

              <div className="text-left leading-tight">
                <p className="text-xs sm:text-sm font-bold text-[#141A13]">
                  {EVENT_INFO.weekday}
                </p>
                <p className="text-xs sm:text-sm font-extrabold text-[#246E29]">
                  {EVENT_INFO.time}
                </p>
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 text-lg sm:text-xl font-extrabold tracking-tight text-[#5E0A10]">
              <MapPin className="h-5 w-5 text-[#D90D1E]" />
              <span>{EVENT_INFO.venue}</span>
            </div>
          </div>

          {/* Hero CTAs */}
          <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full max-w-sm sm:max-w-none sm:w-auto">
            <button
              type="button"
              onClick={() => scrollToCard("register")}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#D90D1E] hover:bg-[#B80B19] active:scale-[0.99] text-white font-extrabold text-sm sm:text-base px-7 py-3.5 shadow-[0_10px_25px_rgba(217,13,30,0.3)] transition cursor-pointer"
            >
              <UserPlus className="h-5 w-5" />
              <span>Register &amp; Get Pass</span>
              <ArrowDown className="h-4 w-4 animate-bounce" />
            </button>

            <button
              type="button"
              onClick={() => scrollToCard("lookup")}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white/90 hover:bg-white border border-[#141A13]/15 text-[#141A13] font-bold text-sm px-5 py-3.5 shadow-sm transition cursor-pointer"
            >
              <QrCode className="h-4 w-4 text-[#246E29]" />
              <span>Download Saved Ticket</span>
            </button>
          </div>
        </div>

        <div className="text-center text-[11px] font-bold uppercase tracking-[0.2em] text-[#141A13]/45">
          Scroll for Registration
        </div>
      </section>

      {/* Second Section: Registration & Existing Pass Lookup Card */}
      <section
        ref={cardRef}
        className="relative z-10 px-4 sm:px-6 py-14 sm:py-20 bg-gradient-to-b from-transparent via-[#E5ECD9]/80 to-[#DCE8C8]/90"
      >
        <div className="max-w-lg mx-auto rounded-3xl border-2 border-[#141A13]/12 bg-white/95 backdrop-blur-md shadow-[0_24px_60px_rgba(20,26,19,0.12)] overflow-hidden">
          {/* Top Accent Bar */}
          <div className="h-2 w-full bg-gradient-to-r from-[#2F8F36] via-[#D9EB26] to-[#D90D1E]" />

          {/* Tabs */}
          <div className="grid grid-cols-2 border-b border-[#141A13]/10 bg-[#F6F9F2]">
            <button
              type="button"
              onClick={() => {
                setActiveTab("register");
                setLookupError("");
              }}
              className={`flex items-center justify-center gap-2 py-3.5 text-sm font-bold transition cursor-pointer ${
                activeTab === "register"
                  ? "bg-white text-[#D90D1E] border-b-2 border-[#D90D1E]"
                  : "text-[#141A13]/60 hover:text-[#141A13]"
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
              className={`flex items-center justify-center gap-2 py-3.5 text-sm font-bold transition cursor-pointer ${
                activeTab === "lookup"
                  ? "bg-white text-[#246E29] border-b-2 border-[#246E29]"
                  : "text-[#141A13]/60 hover:text-[#141A13]"
              }`}
            >
              <QrCode className="h-4 w-4" />
              <span>Get My Ticket</span>
            </button>
          </div>

          <div className="p-6 sm:p-8">
            {activeTab === "register" ? (
              <form onSubmit={handleRegister} className="space-y-4">
                <div className="text-center mb-4">
                  <h2 className="font-display text-2xl font-extrabold text-[#141A13]">
                    Delegate Registration
                  </h2>
                  <p className="text-xs sm:text-sm text-[#141A13]/65 mt-1">
                    Fill in your details to generate your unique QR entry ticket.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#141A13]/75 mb-1.5">
                    Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full rounded-xl border border-[#141A13]/20 bg-[#F8FAF5] px-4 py-3 text-sm font-medium text-[#141A13] placeholder:text-[#141A13]/35 focus:border-[#2F8F36] focus:ring-2 focus:ring-[#2F8F36]/20 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#141A13]/75 mb-1.5">
                    Mobile Number
                  </label>
                  <div className="relative flex items-center">
                    <span className="absolute left-3.5 text-sm font-bold text-[#246E29] select-none">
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
                      className="w-full rounded-xl border border-[#141A13]/20 bg-[#F8FAF5] pl-12 pr-4 py-3 text-sm font-semibold tracking-wider text-[#141A13] placeholder:text-[#141A13]/35 placeholder:tracking-normal focus:border-[#2F8F36] focus:ring-2 focus:ring-[#2F8F36]/20 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#141A13]/75 mb-1.5">
                    Sector
                  </label>
                  <select
                    required
                    value={sector}
                    onChange={(e) => setSector(e.target.value)}
                    className="w-full rounded-xl border border-[#141A13]/20 bg-[#F8FAF5] px-4 py-3 text-sm font-medium text-[#141A13] focus:border-[#2F8F36] focus:ring-2 focus:ring-[#2F8F36]/20 focus:outline-none"
                  >
                    <option value="" disabled>
                      Select your Sector
                    </option>
                    {SECTORS.map((sec) => (
                      <option key={sec} value={sec}>
                        {sec}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#141A13]/75 mb-1.5">
                    Designation
                  </label>
                  <select
                    required
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    className="w-full rounded-xl border border-[#141A13]/20 bg-[#F8FAF5] px-4 py-3 text-sm font-medium text-[#141A13] focus:border-[#2F8F36] focus:ring-2 focus:ring-[#2F8F36]/20 focus:outline-none"
                  >
                    {DESIGNATIONS.map((des) => (
                      <option key={des} value={des}>
                        {des}
                      </option>
                    ))}
                  </select>
                </div>

                {formError && (
                  <div className="rounded-xl border border-rose-300 bg-rose-50 p-3.5 text-xs sm:text-sm text-rose-800 space-y-2.5">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                      <span>{formError}</span>
                    </div>
                    {existingPassId && (
                      <button
                        type="button"
                        onClick={() => navigate(`/pass/${existingPassId}`)}
                        className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#246E29] text-white py-2 text-xs font-bold hover:opacity-95 transition cursor-pointer"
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
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#D90D1E] hover:bg-[#B80B19] disabled:opacity-60 text-white font-extrabold py-3.5 text-sm sm:text-base shadow-lg transition cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      <span>Generating QR Ticket...</span>
                    </>
                  ) : (
                    <>
                      <QrCode className="h-5 w-5" />
                      <span>Register &amp; Get QR Pass</span>
                    </>
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleLookup} className="space-y-4">
                <div className="text-center mb-4">
                  <div className="h-11 w-11 rounded-2xl bg-[#EBF5E6] border border-[#2F8F36]/25 flex items-center justify-center text-[#246E29] mx-auto mb-3">
                    <Smartphone className="h-5 w-5" />
                  </div>
                  <h2 className="font-display text-2xl font-extrabold text-[#141A13]">
                    Download Your Ticket
                  </h2>
                  <p className="text-xs sm:text-sm text-[#141A13]/65 mt-1">
                    Enter your registered mobile number to view and download
                    your QR pass.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#141A13]/75 mb-1.5">
                    Registered Mobile Number
                  </label>
                  <div className="relative flex items-center">
                    <span className="absolute left-3.5 text-sm font-bold text-[#246E29] select-none">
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
                      className="w-full rounded-xl border border-[#141A13]/20 bg-[#F8FAF5] pl-12 pr-4 py-3 text-sm font-semibold tracking-wider text-[#141A13] placeholder:text-[#141A13]/35 placeholder:tracking-normal focus:border-[#2F8F36] focus:ring-2 focus:ring-[#2F8F36]/20 focus:outline-none"
                    />
                  </div>
                </div>

                {lookupError && (
                  <div className="flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs sm:text-sm text-rose-800">
                    <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{lookupError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={lookupLoading}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#246E29] hover:bg-[#1B551F] disabled:opacity-60 text-white font-extrabold py-3.5 text-sm sm:text-base shadow-lg transition cursor-pointer"
                >
                  {lookupLoading ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      <span>Finding Pass...</span>
                    </>
                  ) : (
                    <>
                      <QrCode className="h-5 w-5" />
                      <span>Open My Ticket</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Footer matching poster contact details */}
      <footer className="relative z-10 border-t border-[#141A13]/10 bg-[#EEF2E9]/90 py-6 px-5 sm:px-8">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#141A13]/70">
          <div className="flex items-baseline gap-1.5">
            <span className="font-cooper text-base text-[#141A13]">
              {EVENT_INFO.orgShort}
            </span>
            <span className="font-extrabold uppercase tracking-wider text-[#141A13]">
              {EVENT_INFO.divisionName}
            </span>
          </div>

          <a
            href={`mailto:${EVENT_INFO.email}`}
            className="inline-flex items-center gap-1.5 font-medium hover:text-[#141A13] transition"
          >
            <Mail className="h-3.5 w-3.5 text-[#D90D1E]" />
            <span>{EVENT_INFO.email}</span>
          </a>
        </div>
      </footer>
    </div>
  );
}