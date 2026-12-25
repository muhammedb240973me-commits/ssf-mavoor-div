import { type FormEvent, useEffect, useState } from "react";
import { supabase, type Delegate } from "../lib/supabase";
import { SECTORS, DESIGNATIONS } from "../lib/eventData";
import {
  X,
  UserPlus,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";

interface ManualEntryModalProps {
  onClose: () => void;
  onAdded: (delegate: Delegate, isExisting?: boolean) => void;
}

export default function ManualEntryModal({
  onClose,
  onAdded,
}: ManualEntryModalProps) {
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [sector, setSector] = useState("");
  const [designation, setDesignation] = useState(DESIGNATIONS[0]);
  const [markCheckedIn, setMarkCheckedIn] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [existingDelegate, setExistingDelegate] = useState<Delegate | null>(
    null
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, submitting]);

  const handleCheckInExisting = async () => {
    if (!existingDelegate) return;

    setSubmitting(true);
    setError("");
    try {
      const { data: updated, error: updateErr } = await supabase
        .from("delegates")
        .update({
          is_checked_in: true,
          // checked_in_at: new Date().toISOString(), // Uncomment if your delegates table has this column
        })
        .eq("id", existingDelegate.id)
        .select("*")
        .single();

      if (updateErr) throw updateErr;

      onAdded(updated as Delegate, true);
      onClose();
    } catch (err) {
      console.error("Existing check-in failed:", err);
      setError("Could not check in this delegate. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setExistingDelegate(null);

    const cleanName = name.trim();
    const cleanMobile = mobile.replace(/\D/g, "").slice(-10);

    if (!cleanName || cleanMobile.length !== 10 || !sector || !designation) {
      setError(
        "Please enter Name, 10-digit Mobile Number, Sector, and Designation."
      );
      return;
    }

    setSubmitting(true);
    try {
      // Check if they already registered online
      const { data: existing, error: lookupErr } = await supabase
        .from("delegates")
        .select("*")
        .eq("mobile", cleanMobile)
        .maybeSingle();

      if (lookupErr) throw lookupErr;

      if (existing) {
        setExistingDelegate(existing as Delegate);
        setError(
          `${existing.name} (${existing.sector}) is already registered with ${cleanMobile}.`
        );
        return;
      }

      const randomTag = Math.random().toString(36).substring(2, 6).toUpperCase();
      const passId = `PTS-${cleanMobile.slice(-4)}-${randomTag}`;

      const { data: inserted, error: insertErr } = await supabase
        .from("delegates")
        .insert({
          name: cleanName,
          mobile: cleanMobile,
          pass_id: passId,
          sector,
          designation,
          is_checked_in: markCheckedIn,
          // checked_in_at: markCheckedIn ? new Date().toISOString() : null, // Uncomment if your table has this column
        })
        .select("*")
        .single();

      if (insertErr) {
        if (insertErr.code === "23505") {
          const { data: dup } = await supabase
            .from("delegates")
            .select("*")
            .eq("mobile", cleanMobile)
            .maybeSingle();

          if (dup) {
            setExistingDelegate(dup as Delegate);
            setError(
              `${dup.name} (${dup.sector}) is already registered with ${cleanMobile}.`
            );
            return;
          }
        }
        throw insertErr;
      }

      onAdded(inserted as Delegate, false);
      onClose();
    } catch (err) {
      console.error("Manual entry failed:", err);
      setError("Failed to add delegate to database. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 sm:p-4"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="manual-entry-title"
        className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-white text-slate-900 shadow-2xl border border-slate-200 overflow-hidden max-h-[92dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <UserPlus className="h-4 w-4" />
            </div>
            <div>
              <h2
                id="manual-entry-title"
                className="text-base font-bold text-slate-900 leading-tight"
              >
                Manual Walk-in Entry
              </h2>
              <p className="text-xs text-slate-500">
                Add an unregistered delegate directly
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 disabled:opacity-50 transition cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
              Full Name
            </label>
            <input
              type="text"
              autoFocus
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter delegate name"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
              Mobile Number
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-3.5 text-sm font-semibold text-slate-500 select-none">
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
                  if (error) setError("");
                  if (existingDelegate) setExistingDelegate(null);
                }}
                placeholder="10-digit mobile number"
                className="w-full rounded-xl border border-slate-300 bg-white pl-12 pr-3.5 py-2.5 text-sm font-medium tracking-wider text-slate-900 placeholder:tracking-normal focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
                Sector
              </label>
              <select
                required
                value={sector}
                onChange={(e) => setSector(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
              >
                <option value="" disabled>
                  Select Sector
                </option>
                {SECTORS.map((sec) => (
                  <option key={sec} value={sec}>
                    {sec}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
                Designation
              </label>
              <select
                required
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
              >
                {DESIGNATIONS.map((des) => (
                  <option key={des} value={des}>
                    {des}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={markCheckedIn}
              onChange={(e) => setMarkCheckedIn(e.target.checked)}
              className="h-4 w-4 rounded accent-emerald-600"
            />
            <span className="text-xs sm:text-sm font-medium text-emerald-900">
              Mark as checked in immediately
            </span>
          </label>

          {error && (
            <div
              className={`rounded-xl border p-3 text-xs sm:text-sm space-y-2.5 ${
                existingDelegate
                  ? "border-amber-300 bg-amber-50 text-amber-900"
                  : "border-rose-200 bg-rose-50 text-rose-800"
              }`}
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>

              {existingDelegate &&
                (existingDelegate.is_checked_in ? (
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Already checked in</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleCheckInExisting}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white py-2 text-xs font-semibold transition cursor-pointer"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Check In Existing Delegate</span>
                  </button>
                ))}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-50 transition cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Adding...</span>
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  <span>Add Delegate</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}