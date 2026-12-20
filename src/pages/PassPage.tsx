import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { toPng } from "html-to-image";
import { supabase, type Delegate } from "../lib/supabase";
import { EVENT_INFO } from "../lib/eventData";
import PosterArtwork from "../components/PosterArtwork";
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  CheckCircle2,
  Download,
  Loader2,
  ShieldAlert,
} from "lucide-react";

export default function PassPage() {
  const { id } = useParams<{ id: string }>();
  const ticketRef = useRef<HTMLDivElement | null>(null);

  const [pass, setPass] = useState<Delegate | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;

    const fetchPass = async () => {
      try {
        const { data, error: dbErr } = await supabase
          .from("delegates")
          .select("*")
          .eq("id", id)
          .maybeSingle();

        if (dbErr || !data) {
          setError("Digital pass not found.");
        } else {
          setPass(data as Delegate);
        }
      } catch {
        setError("Failed to load digital pass. Please check your connection.");
      } finally {
        setLoading(false);
      }
    };

    fetchPass();
  }, [id]);

  const handleDownloadTicket = async () => {
    if (!ticketRef.current || !pass) return;

    setDownloading(true);
    try {
      const dataUrl = await toPng(ticketRef.current, {
        cacheBust: true,
        pixelRatio: 3,
        backgroundColor: "#eef2e9",
      });

      const safeName = pass.name.trim().replace(/[^a-zA-Z0-9]+/g, "_");
      const link = document.createElement("a");
      link.download = `PromptingTheSoul_Pass_${safeName}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("Download failed:", err);
      alert("Could not generate image. Please take a screenshot or retry.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-halftone text-[#141A13] flex flex-col justify-between px-4 sm:px-6 py-5">
      <header className="max-w-md w-full mx-auto flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#141A13]/75 hover:text-[#141A13] transition"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back</span>
        </Link>

        <div className="flex items-baseline gap-1">
          <span className="font-cooper text-base text-[#141A13]">
            {EVENT_INFO.orgShort}
          </span>
          <span className="text-[11px] font-bold uppercase text-[#246E29]">
            {EVENT_INFO.divisionName}
          </span>
        </div>
      </header>

      <main className="my-auto py-6 max-w-md w-full mx-auto">
        {loading && (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#2F8F36] border-t-transparent" />
            <p className="text-xs font-bold uppercase tracking-widest text-[#141A13]/50">
              Loading Pass...
            </p>
          </div>
        )}

        {!loading && error && (
          <div className="rounded-3xl border border-rose-300 bg-white p-6 text-center space-y-4 shadow-md">
            <ShieldAlert className="h-10 w-10 text-[#D90D1E] mx-auto" />
            <h1 className="text-lg font-bold">Pass Not Found</h1>
            <p className="text-sm text-[#141A13]/70">{error}</p>
            <Link
              to="/"
              className="inline-block rounded-xl bg-[#D90D1E] text-white font-bold text-sm px-5 py-2.5"
            >
              Back to Home
            </Link>
          </div>
        )}

        {!loading && pass && (
          <div className="space-y-4">
            {/* Exportable Ticket Card */}
            <div
              ref={ticketRef}
              className="relative rounded-3xl border-2 border-[#2F8F36]/30 bg-white shadow-[0_22px_55px_rgba(20,26,19,0.16)] overflow-hidden"
            >
              {/* Ticket Header Band */}
              <div className="relative px-5 pt-5 pb-4 bg-[linear-gradient(135deg,#1d5f23_0%,#2f8f36_58%,#a9d82a_100%)] text-white flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-cooper text-xl text-[#F4EC1B]">
                      {EVENT_INFO.orgShort}
                    </span>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-white/95">
                      {EVENT_INFO.divisionName}
                    </span>
                  </div>

                  <p className="font-display text-2xl font-extrabold leading-tight mt-0.5 text-[#F4EC1B] [text-shadow:_1px_1px_0_#141A13]">
                    Prompting <span className="bg-[#D90D1E] text-white text-sm px-1.5 py-0.5 rounded-sm align-middle">the</span> soul
                  </p>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-white/95 mt-2 font-semibold">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3 text-[#F4EC1B]" />
                      25 Dec 2026, Fri
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3 text-[#F4EC1B]" />
                      {EVENT_INFO.time}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-[#F4EC1B]" />
                      {EVENT_INFO.venue}
                    </span>
                  </div>
                </div>

                <PosterArtwork className="w-16 h-16 shrink-0" />
              </div>

              {/* Ticket Perforation Line & Notches */}
              <div className="relative flex items-center justify-between -mt-3 pointer-events-none">
                <div className="h-6 w-6 -ml-3 rounded-full bg-[#EEF2E9] border-r border-[#2F8F36]/25" />
                <div className="flex-1 border-b-2 border-dashed border-[#141A13]/15 mx-1" />
                <div className="h-6 w-6 -mr-3 rounded-full bg-[#EEF2E9] border-l border-[#2F8F36]/25" />
              </div>

              {/* QR Code & Details */}
              <div className="px-6 pt-3 pb-6 flex flex-col items-center text-center">
                <div className="p-3.5 rounded-2xl bg-[#F8FAF5] border-2 border-[#141A13]/10 shadow-sm">
                  <QRCodeSVG
                    value={pass.id}
                    size={190}
                    level="H"
                    bgColor="#F8FAF5"
                    fgColor="#141A13"
                  />
                </div>

                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#141A13]/45 mt-3">
                  Present this QR at the Check-in Desk
                </p>

                <div className="mt-2.5">
                  {pass.is_checked_in ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 border border-emerald-300 px-3.5 py-1 text-xs font-extrabold text-emerald-800">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Checked In
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D9EB26]/45 border border-[#86C228]/50 px-3.5 py-1 text-xs font-extrabold text-[#174C1E]">
                      <Clock className="h-3.5 w-3.5" />
                      Delegate Entry Pass
                    </span>
                  )}
                </div>

                <div className="w-full mt-5 rounded-2xl border border-[#141A13]/10 bg-[#F6F9F2] p-4 text-left space-y-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#141A13]/50">
                      Delegate Name
                    </p>
                    <p className="text-lg sm:text-xl font-extrabold text-[#141A13] leading-snug">
                      {pass.name}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#141A13]/10">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#141A13]/50">
                        Sector
                      </p>
                      <p className="text-sm font-bold text-[#141A13] mt-0.5">
                        {pass.sector}
                      </p>
                    </div>

                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#141A13]/50">
                        Designation
                      </p>
                      <p className="text-sm font-extrabold text-[#D90D1E] mt-0.5">
                        {pass.designation}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#141A13]/10">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#141A13]/50">
                        Mobile
                      </p>
                      <p className="text-xs font-mono font-semibold text-[#141A13]/85 mt-0.5">
                        {pass.mobile}
                      </p>
                    </div>

                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#141A13]/50">
                        Pass ID
                      </p>
                      <p className="text-xs font-mono font-bold text-[#246E29] mt-0.5">
                        {pass.pass_id}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Download Ticket Button */}
            <button
              type="button"
              onClick={handleDownloadTicket}
              disabled={downloading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#D90D1E] hover:bg-[#B80B19] disabled:opacity-60 text-white font-extrabold py-3.5 text-sm shadow-lg transition cursor-pointer"
            >
              {downloading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Generating Ticket Image...</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  <span>Download Ticket</span>
                </>
              )}
            </button>
          </div>
        )}
      </main>

      <footer className="max-w-md w-full mx-auto text-center text-[11px] font-medium text-[#141A13]/50">
        <span className="font-cooper text-[#141A13]/75">{EVENT_INFO.orgShort}</span>{" "}
        {EVENT_INFO.divisionName} • Prompting the soul
      </footer>
    </div>
  );
}