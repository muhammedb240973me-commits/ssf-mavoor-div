import React, { useEffect, useRef, useState, useMemo, useCallback } from "react";
import { Link } from "react-router-dom";
import { Html5Qrcode } from "html5-qrcode";
import { supabase, type Delegate } from "../lib/supabase";
import { EVENT_INFO } from "../lib/eventData";
import { UserPlus } from "lucide-react";
import ManualEntryModal from "../components/ManualEntryModal";
import {
  Camera,
  CameraOff,
  Search,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ShieldCheck,
  LogOut,
  Sun,
  Moon,
  Users,
  UserCheck,
  Clock,
  RefreshCw,
  QrCode,
  Undo2,
  X,
  Volume2,
  VolumeX,
} from "lucide-react";

interface ScanFeedback {
  type: "success" | "warning" | "error";
  title: string;
  subtitle: string;
}

export default function CheckinPage() {
  const [authed, setAuthed] = useState(
    () => sessionStorage.getItem("pts_checkin_auth") === "true"
  );
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  const [darkMode, setDarkMode] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [delegates, setDelegates] = useState<Delegate[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "PENDING" | "CHECKED_IN"
  >("ALL");
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [showManualEntry, setShowManualEntry] = useState(false);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [scanFeedback, setScanFeedback] = useState<ScanFeedback | null>(null);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lastScannedRef = useRef<{ code: string; time: number }>({
    code: "",
    time: 0,
  });
  const busyScanRef = useRef(false);

  useEffect(() => {
    if (localStorage.getItem("pts-theme") === "dark") {
      setDarkMode(true);
      document.documentElement.classList.add("dark");
    }
  }, []);

  const toggleTheme = () => {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("pts-theme", next ? "dark" : "light");
  };

  const playBeep = useCallback(
    (type: "success" | "warning" | "error") => {
      if (!soundEnabled || typeof window === "undefined") return;
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        if (type === "success") {
          osc.frequency.setValueAtTime(880, ctx.currentTime);
          osc.frequency.setValueAtTime(1174, ctx.currentTime + 0.1);
          gain.gain.setValueAtTime(0.2, ctx.currentTime);
          osc.start();
          osc.stop(ctx.currentTime + 0.22);
        } else if (type === "warning") {
          osc.frequency.setValueAtTime(520, ctx.currentTime);
          gain.gain.setValueAtTime(0.2, ctx.currentTime);
          osc.start();
          osc.stop(ctx.currentTime + 0.28);
        } else {
          osc.type = "sawtooth";
          osc.frequency.setValueAtTime(220, ctx.currentTime);
          gain.gain.setValueAtTime(0.2, ctx.currentTime);
          osc.start();
          osc.stop(ctx.currentTime + 0.35);
        }
      } catch {
        // Audio blocked by browser policy
      }
    },
    [soundEnabled]
  );

  const fetchDelegates = useCallback(async () => {
    setLoadingData(true);
    try {
      const { data } = await supabase
        .from("delegates")
        .select("*")
        .order("sector", { ascending: true })
        .order("name", { ascending: true });
      setDelegates((data as Delegate[]) || []);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (authed) fetchDelegates();
  }, [authed, fetchDelegates]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const validUser = import.meta.env.VITE_CHECKIN_USERID || "checkin";
    const validPass = import.meta.env.VITE_CHECKIN_PASSWORD || "ssfcheckin2026";

    if (userId === validUser && password === validPass) {
      sessionStorage.setItem("pts_checkin_auth", "true");
      setAuthed(true);
      setLoginError("");
    } else {
      setLoginError("Invalid Check-in User ID or Password.");
    }
  };

  const stopCamera = useCallback(async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        scannerRef.current.clear();
      } catch {
        // Ignore cleanup errors
      }
      scannerRef.current = null;
    }
    setCameraActive(false);
    setCameraStarting(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const handleLogout = async () => {
    await stopCamera();
    sessionStorage.removeItem("pts_checkin_auth");
    setAuthed(false);
    setUserId("");
    setPassword("");
    setScanFeedback(null);
    setShowManualEntry(false);
  };

  const processScan = useCallback(
    async (decodedText: string) => {
      const now = Date.now();
      if (
        decodedText === lastScannedRef.current.code &&
        now - lastScannedRef.current.time < 3500
      ) {
        return;
      }
      if (busyScanRef.current) return;

      lastScannedRef.current = { code: decodedText, time: now };
      busyScanRef.current = true;

      try {
        const cleanCode = decodedText.trim();
        const isUuid =
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            cleanCode
          );

        const query = supabase.from("delegates").select("*");
        const { data: delegate } = isUuid
          ? await query.eq("id", cleanCode).maybeSingle()
          : await query
              .or(`pass_id.eq.${cleanCode},mobile.eq.${cleanCode}`)
              .maybeSingle();

        if (!delegate) {
          playBeep("error");
          setScanFeedback({
            type: "error",
            title: "Invalid QR Pass",
            subtitle: "No matching delegate found in the database.",
          });
          return;
        }

        if (delegate.is_checked_in) {
          playBeep("warning");
          const t = delegate.checked_in_at
            ? new Date(delegate.checked_in_at).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })
            : "earlier";
          setScanFeedback({
            type: "warning",
            title: `Already Checked In: ${delegate.name}`,
            subtitle: `${delegate.designation} • ${delegate.sector} (${t})`,
          });
          return;
        }

        const timestamp = new Date().toISOString();
        const { data: updated, error } = await supabase
          .from("delegates")
          .update({ is_checked_in: true, checked_in_at: timestamp })
          .eq("id", delegate.id)
          .select("*")
          .single();

        if (error || !updated) throw error;

        playBeep("success");
        setDelegates((prev) =>
          prev.map((d) => (d.id === updated.id ? (updated as Delegate) : d))
        );
        setScanFeedback({
          type: "success",
          title: `Checked In: ${updated.name}`,
          subtitle: `${updated.designation} • ${updated.sector} (${updated.mobile})`,
        });
      } catch {
        playBeep("error");
        setScanFeedback({
          type: "error",
          title: "Connection Error",
          subtitle: "Could not verify QR pass. Check your internet.",
        });
      } finally {
        busyScanRef.current = false;
      }
    },
    [playBeep]
  );

  const scanHandlerRef = useRef(processScan);
  useEffect(() => {
    scanHandlerRef.current = processScan;
  }, [processScan]);

  const startCamera = async () => {
    setCameraError("");
    setCameraStarting(true);

    try {
      await stopCamera();
      await new Promise((r) => setTimeout(r, 120));

      const qr = new Html5Qrcode("qr-reader");
      scannerRef.current = qr;

      await qr.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 230, height: 230 }, aspectRatio: 1.0 },
        (text) => scanHandlerRef.current(text),
        () => {}
      );
      setCameraActive(true);
    } catch {
      setCameraError(
        "Unable to access camera. Allow camera permission and open in Chrome or Safari over HTTPS."
      );
      setCameraActive(false);
    } finally {
      setCameraStarting(false);
    }
  };

  const handleManualAction = async (
    delegate: Delegate,
    action: "checkin" | "undo"
  ) => {
    setProcessingId(delegate.id);
    try {
      const payload =
        action === "undo"
          ? { is_checked_in: false, checked_in_at: null }
          : { is_checked_in: true, checked_in_at: new Date().toISOString() };

      const { data: updated, error } = await supabase
        .from("delegates")
        .update(payload)
        .eq("id", delegate.id)
        .select("*")
        .single();

      if (!error && updated) {
        setDelegates((prev) =>
          prev.map((d) => (d.id === updated.id ? (updated as Delegate) : d))
        );
        if (action === "checkin") {
          playBeep("success");
          setScanFeedback({
            type: "success",
            title: `Checked In: ${updated.name}`,
            subtitle: `${updated.designation} • ${updated.sector}`,
          });
        }
      }
    } finally {
      setProcessingId(null);
    }
  };

  const handleManualAdded = useCallback(
    (record: Delegate, isExisting?: boolean) => {
      setDelegates((prev) =>
        isExisting || prev.some((d) => d.id === record.id)
          ? prev.map((d) => (d.id === record.id ? record : d))
          : [record, ...prev]
      );

      if (record.is_checked_in) {
        playBeep("success");
        setScanFeedback({
          type: "success",
          title: isExisting
            ? `Checked In: ${record.name}`
            : `Walk-in Added & Checked In: ${record.name}`,
          subtitle: `${record.designation} • ${record.sector} (${record.mobile})`,
        });
      } else {
        setScanFeedback({
          type: "success",
          title: `Walk-in Added: ${record.name}`,
          subtitle: `${record.designation} • ${record.sector} (${record.mobile})`,
        });
      }
    },
    [playBeep]
  );

  const stats = useMemo(() => {
    const total = delegates.length;
    const checkedIn = delegates.filter((d) => d.is_checked_in).length;
    return { total, checkedIn, pending: total - checkedIn };
  }, [delegates]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return delegates.filter((d) => {
      if (statusFilter === "CHECKED_IN" && !d.is_checked_in) return false;
      if (statusFilter === "PENDING" && d.is_checked_in) return false;
      if (!q) return true;
      return (
        d.name.toLowerCase().includes(q) ||
        d.mobile.includes(q) ||
        d.sector.toLowerCase().includes(q) ||
        d.designation.toLowerCase().includes(q) ||
        d.pass_id.toLowerCase().includes(q)
      );
    });
  }, [delegates, searchQuery, statusFilter]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto flex h-16 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-baseline gap-1.5">
              <span className="font-cooper text-2xl text-[#246E29] dark:text-[#A6D92D]">
                {EVENT_INFO.orgShort}
              </span>
              <span className="text-base font-bold">{EVENT_INFO.divisionName}</span>
            </Link>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              <QrCode className="h-3.5 w-3.5" />
              Check-in Desk
            </span>
          </div>

          <div className="flex items-center gap-2">
            {authed && (
              <button
                type="button"
                onClick={() => setSoundEnabled(!soundEnabled)}
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 cursor-pointer"
              >
                {soundEnabled ? (
                  <Volume2 className="h-5 w-5 text-emerald-600" />
                ) : (
                  <VolumeX className="h-5 w-5 text-slate-400" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 cursor-pointer"
            >
              {darkMode ? (
                <Sun className="h-5 w-5 text-amber-400" />
              ) : (
                <Moon className="h-5 w-5 text-slate-700" />
              )}
            </button>

            {authed && (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {!authed ? (
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xl">
            <div className="flex flex-col items-center text-center mb-6">
              <div className="h-12 w-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center text-[#246E29] dark:text-[#A6D92D] mb-3">
                <ShieldCheck className="h-7 w-7" />
              </div>
              <h1 className="text-xl font-bold">Check-in Volunteer Login</h1>
              <p className="text-sm text-slate-500 mt-1">
                Prompting the soul • {EVENT_INFO.divisionName}
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">User ID</label>
                <input
                  type="text"
                  required
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
              {loginError && (
                <p className="text-sm text-rose-600 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg px-3 py-2">
                  {loginError}
                </p>
              )}
              <button
                type="submit"
                className="w-full rounded-xl bg-[#246E29] hover:bg-[#1B551F] text-white font-semibold py-2.5 text-sm cursor-pointer"
              >
                Open Scanner
              </button>
            </form>
          </div>
        </div>
      ) : (
        <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 space-y-6">
          {/* Counters */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between">
              <div>
                <p className="text-[11px] uppercase font-medium text-slate-500">Total</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
              <Users className="h-5 w-5 text-blue-500 hidden sm:block" />
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between">
              <div>
                <p className="text-[11px] uppercase font-medium text-slate-500">Checked In</p>
                <p className="text-2xl font-bold text-emerald-600">{stats.checkedIn}</p>
              </div>
              <UserCheck className="h-5 w-5 text-emerald-500 hidden sm:block" />
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between">
              <div>
                <p className="text-[11px] uppercase font-medium text-slate-500">Pending</p>
                <p className="text-2xl font-bold text-amber-600">{stats.pending}</p>
              </div>
              <Clock className="h-5 w-5 text-amber-500 hidden sm:block" />
            </div>
          </div>

          {/* QR Scanner */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <QrCode className="h-5 w-5 text-emerald-600" />
                  Instant QR Scanner
                </h2>
                <p className="text-xs sm:text-sm text-slate-500">
                  Scanning automatically marks check-in—no extra click required.
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={startCamera}
                  disabled={cameraActive || cameraStarting}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#246E29] hover:bg-[#1B551F] disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
                >
                  <Camera className="h-4 w-4" />
                  {cameraStarting ? "Starting..." : "Camera On"}
                </button>

                <button
                  type="button"
                  onClick={stopCamera}
                  disabled={!cameraActive && !cameraStarting}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-rose-300 bg-rose-50 dark:bg-rose-950/50 disabled:opacity-40 text-rose-700 dark:text-rose-300 text-sm font-semibold cursor-pointer"
                >
                  <CameraOff className="h-4 w-4" />
                  Camera Off
                </button>
              </div>
            </div>

            {cameraError && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 dark:bg-rose-950/50 p-3 text-sm text-rose-700 dark:text-rose-300">
                {cameraError}
              </div>
            )}

            <div className="mt-4 flex flex-col items-center">
              <div
                className={`w-full max-w-sm overflow-hidden rounded-2xl border-2 ${
                  cameraActive || cameraStarting
                    ? "border-emerald-500 bg-black"
                    : "border-dashed border-slate-300 dark:border-slate-700 bg-slate-100/70 dark:bg-slate-800/40"
                }`}
              >
                <div
                  id="qr-reader"
                  className={
                    cameraActive || cameraStarting
                      ? "w-full min-h-[280px]"
                      : "hidden"
                  }
                />
                {!cameraActive && !cameraStarting && (
                  <div className="py-12 px-4 text-center flex flex-col items-center">
                    <Camera className="h-8 w-8 text-slate-400 mb-2" />
                    <p className="text-sm text-slate-500">
                      Tap <strong>Camera On</strong> to start scanning
                    </p>
                  </div>
                )}
              </div>
            </div>

            {scanFeedback && (
              <div
                className={`mt-4 rounded-2xl border p-4 flex items-start justify-between gap-3 ${
                  scanFeedback.type === "success"
                    ? "border-emerald-300 bg-emerald-50 dark:bg-emerald-950/70 text-emerald-900 dark:text-emerald-100"
                    : scanFeedback.type === "warning"
                    ? "border-amber-300 bg-amber-50 dark:bg-amber-950/70 text-amber-900 dark:text-amber-100"
                    : "border-rose-300 bg-rose-50 dark:bg-rose-950/70 text-rose-900 dark:text-rose-100"
                }`}
              >
                <div className="flex items-start gap-3">
                  {scanFeedback.type === "success" && (
                    <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0" />
                  )}
                  {scanFeedback.type === "warning" && (
                    <AlertTriangle className="h-6 w-6 text-amber-600 shrink-0" />
                  )}
                  {scanFeedback.type === "error" && (
                    <XCircle className="h-6 w-6 text-rose-600 shrink-0" />
                  )}
                  <div>
                    <p className="font-bold">{scanFeedback.title}</p>
                    <p className="text-xs sm:text-sm opacity-90">
                      {scanFeedback.subtitle}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setScanFeedback(null)}
                  className="opacity-60 hover:opacity-100 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
          </section>

          {/* Search & Filter */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Name, Mobile, Sector, or Designation..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-10 pr-4 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { key: "ALL", label: `All (${stats.total})` },
                  { key: "PENDING", label: `Pending (${stats.pending})` },
                  { key: "CHECKED_IN", label: `Checked In (${stats.checkedIn})` },
                ] as const
              ).map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setStatusFilter(t.key)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                    statusFilter === t.key
                      ? "bg-[#246E29] text-white"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  {t.label}
                </button>
              ))}
              <button
                type="button"
                onClick={fetchDelegates}
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer"
              >
                <RefreshCw className={`h-4 w-4 ${loadingData ? "animate-spin" : ""}`} />
              </button>
              <button
                type="button"
                onClick={() => setShowManualEntry(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#246E29] hover:bg-[#1B551F] active:scale-[0.98] text-white text-xs sm:text-sm font-semibold shadow-sm transition shrink-0 cursor-pointer"
              >
                <UserPlus className="h-4 w-4" />
                <span>Add Walk-in</span>
              </button>
            </div>
          </section>

          {/* Delegates Table */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto shadow-sm">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-xs uppercase text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-3.5 px-4 w-12">Sl</th>
                  <th className="py-3.5 px-4 min-w-[170px]">Name</th>
                  <th className="py-3.5 px-4 min-w-[120px]">Mobile</th>
                  <th className="py-3.5 px-4 min-w-[130px]">Sector</th>
                  <th className="py-3.5 px-4 min-w-[160px]">Designation</th>
                  <th className="py-3.5 px-4 min-w-[120px]">Status</th>
                  <th className="py-3.5 px-4 text-right min-w-[130px]">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400">
                      No matching delegates found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((d, idx) => (
                    <tr
                      key={d.id}
                      className={
                        d.is_checked_in
                          ? "bg-emerald-50/40 dark:bg-emerald-950/15"
                          : ""
                      }
                    >
                      <td className="py-3 px-4 text-slate-500 font-semibold">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold">{d.name}</p>
                        <p className="text-xs text-slate-400">{d.pass_id}</p>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs">{d.mobile}</td>
                      <td className="py-3 px-4 font-medium">{d.sector}</td>
                      <td className="py-3 px-4 text-xs font-medium">{d.designation}</td>
                      <td className="py-3 px-4">
                        {d.is_checked_in ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="h-4 w-4" />
                            {d.checked_in_at
                              ? new Date(d.checked_in_at).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })
                              : "Done"}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600">
                            <Clock className="h-3.5 w-3.5" />
                            Pending
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {!d.is_checked_in ? (
                          <button
                            type="button"
                            disabled={processingId === d.id}
                            onClick={() => handleManualAction(d, "checkin")}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#246E29] hover:bg-[#1B551F] text-white text-xs font-semibold cursor-pointer"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Check In
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={processingId === d.id}
                            onClick={() => handleManualAction(d, "undo")}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
                          >
                            <Undo2 className="h-3.5 w-3.5" />
                            Undo
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </section>
        </main>
      )}

      {authed && showManualEntry && (
        <ManualEntryModal
          onClose={() => setShowManualEntry(false)}
          onAdded={handleManualAdded}
        />
      )}
    </div>
  );
}