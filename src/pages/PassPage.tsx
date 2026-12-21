import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { toPng } from "html-to-image";
import { supabase, type Delegate } from "../lib/supabase";
import { EVENT_INFO } from "../lib/eventData";
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  CheckCircle2,
  Download,
  Loader2,
  ShieldAlert,
  Ticket,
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
        backgroundColor: "#060d0a",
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
    <div className="min-h-[100dvh] bg-summit-grid text-[#F4F7F5] flex flex-col justify-between px-4 sm:px-6 py-5 selection:bg-[#34D399]/30">
      <header className="max-w-md w-full mx-auto flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] hover:bg-white/[0.09] px-3.5 py-1.5 text-xs font-medium text-white/80 hover:text-white transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back</span>
        </Link>

        <div className="inline-flex items-baseline gap-1.5">
          <span className="font-cooper text-sm text-[#BEF264]">
            {EVENT_INFO.orgShort}
          </span>
          <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/80">
            {EVENT_INFO.divisionName}
          </span>
        </div>
      </header>

      <main className="my-auto py-6 max-w-md w-full mx-auto">
        {loading && (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="h-9 w-9 animate-spin rounded-full border-2 border-emerald-400/25 border-t-[#BEF264]" />
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/50">
              Loading Pass
            </p>
          </div>
        )}

        {!loading && error && (
          <div className="rounded-3xl border border-rose-400/25 bg-[#0D1A15] p-6 text-center space-y-4">
            <ShieldAlert className="h-10 w-10 text-rose-400 mx-auto" />
            <h1 className="font-display text-xl font-bold">Pass Not Found</h1>
            <p className="text-sm text-[#94ABA0]">{error}</p>
            <Link
              to="/"
              className="inline-block rounded-xl bg-gradient-to-r from-[#10B981] to-[#A3E635] text-[#05110C] font-bold text-sm px-5 py-2.5"
            >
              Back to Home
            </Link>
          </div>
        )}

        {!loading && pass && (
          <div className="space-y-4">
            {/* Exportable Sleek Boarding-Style Ticket (opaque surfaces export sharpest) */}
            <div ref={ticketRef} className="bg-[#060D0A] p-2 rounded-[30px]">
              <div className="relative rounded-3xl border border-emerald-400/25 bg-[linear-gradient(160deg,#11261E_0%,#0B1813_55%,#08110D_100%)] shadow-[0_24px_60px_rgba(0,0,0,0.65)] overflow-hidden">
                {/* Top accent line */}
                <div className="h-[3px] w-full bg-gradient-to-r from-[#10B981] via-[#BEF264] to-[#34D399]" />

                {/* Ticket Header */}
                <div className="px-6 pt-5 pb-5 border-b border-dashed border-white/15">
                  <div className="flex items-center justify-between gap-3">
                    <div className="inline-flex items-baseline gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-0.5">
                      <span className="font-cooper text-xs text-[#BEF264]">
                        {EVENT_INFO.orgShort}
                      </span>
                      <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-emerald-100">
                        {EVENT_INFO.divisionName}
                      </span>
                    </div>

                    <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-[#BEF264]">
                      <Ticket className="h-4 w-4" />
                    </div>
                  </div>

                  <p className="font-display text-2xl sm:text-[1.75rem] font-extrabold tracking-tight leading-tight mt-3.5 text-white">
                    {EVENT_INFO.titleLine1}{" "}
                    <span className="bg-gradient-to-r from-[#34D399] to-[#BEF264] bg-clip-text text-transparent">
                      {EVENT_INFO.titleLine2} {EVENT_INFO.titleLine3}
                    </span>
                  </p>

                  <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[11px] font-medium text-[#A7BDB3] mt-3">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-[#BEF264]" />
                      {EVENT_INFO.dateDay} {EVENT_INFO.dateMonth}{" "}
                      {EVENT_INFO.dateYear}, {EVENT_INFO.weekday}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-[#34D399]" />
                      {EVENT_INFO.time}
                    </span>
                    <span className="inline-flex items-center gap-1 text-white/90 font-semibold">
                      <MapPin className="h-3.5 w-3.5 text-[#BEF264]" />
                      {EVENT_INFO.venue}
                    </span>
                  </div>
                </div>

                {/* Perforation Notches */}
                <div
                  aria-hidden="true"
                  className="relative flex items-center justify-between -mt-3 pointer-events-none"
                >
                  <div className="h-6 w-6 -ml-3 rounded-full bg-[#060D0A] border-r border-emerald-400/25" />
                  <div className="h-6 w-6 -mr-3 rounded-full bg-[#060D0A] border-l border-emerald-400/25" />
                </div>

                {/* QR & Delegate Details */}
                <div className="px-6 pt-2 pb-6 flex flex-col items-center text-center">
                  <div className="p-3.5 rounded-2xl bg-white shadow-[0_12px_30px_rgba(0,0,0,0.4)]">
                    <QRCodeSVG
                      value={pass.id}
                      size={186}
                      level="H"
                      bgColor="#FFFFFF"
                      fgColor="#07120E"
                    />
                  </div>

                  <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-white/40 mt-3.5">
                    Present this QR at the Check-in Desk
                  </p>

                  <div className="mt-3">
                    {pass.is_checked_in ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-400/15 px-3.5 py-1 text-xs font-semibold text-emerald-200">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#BEF264]" />
                        Checked In
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1 text-xs font-semibold text-[#ECFCCB]">
                        <Clock className="h-3.5 w-3.5 text-[#BEF264]" />
                        Delegate Entry Pass
                      </span>
                    )}
                  </div>

                  <div className="w-full mt-5 rounded-2xl border border-white/10 bg-black/30 p-4 text-left space-y-3">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8FA69B]">
                        Delegate Name
                      </p>
                      <p className="font-display text-lg sm:text-xl font-bold text-white leading-snug mt-0.5">
                        {pass.name}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-white/10">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8FA69B]">
                          Sector
                        </p>
                        <p className="text-sm font-semibold text-white/95 mt-0.5">
                          {pass.sector}
                        </p>
                      </div>

                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8FA69B]">
                          Designation
                        </p>
                        <p className="text-xs sm:text-sm font-semibold text-[#BEF264] mt-0.5">
                          {pass.designation}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-white/10">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8FA69B]">
                          Mobile
                        </p>
                        <p className="text-xs font-mono text-white/85 mt-0.5">
                          {pass.mobile}
                        </p>
                      </div>

                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8FA69B]">
                          Pass ID
                        </p>
                        <p className="text-xs font-mono font-semibold text-[#34D399] mt-0.5">
                          {pass.pass_id}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* External Download Button */}
            <button
              type="button"
              onClick={handleDownloadTicket}
              disabled={downloading}
              className="btn-shimmer w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#10B981] via-[#34D399] to-[#A3E635] hover:brightness-105 disabled:opacity-60 text-[#05110C] font-bold py-3.5 text-sm shadow-[0_12px_30px_rgba(16,185,129,0.25)] transition cursor-pointer"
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

      <footer className="max-w-md w-full mx-auto text-center text-[11px] text-white/40">
        <span className="font-cooper text-[#BEF264]/80">
          {EVENT_INFO.orgShort}
        </span>{" "}
        {EVENT_INFO.divisionName} • {EVENT_INFO.titleLine1}{" "}
        {EVENT_INFO.titleLine2} {EVENT_INFO.titleLine3}
      </footer>
    </div>
  );
}