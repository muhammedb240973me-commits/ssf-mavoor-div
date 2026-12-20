import React, { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import * as XLSX from "xlsx";
import { supabase, type Delegate } from "../lib/supabase";
import { EVENT_INFO, SECTORS, DESIGNATIONS } from "../lib/eventData";
import {
  BarChart3,
  Table,
  Menu,
  X,
  Sun,
  Moon,
  LogOut,
  ShieldCheck,
  QrCode,
  Users,
  UserCheck,
  Clock,
  Percent,
  Share2,
  RefreshCw,
  Download,
  Search,
  CheckCircle2,
} from "lucide-react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from "recharts";

export default function AdminPage() {
  const [authed, setAuthed] = useState(
    () => sessionStorage.getItem("pts_admin_auth") === "true"
  );
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  const [activeView, setActiveView] = useState<"analytics" | "delegates">(
    "analytics"
  );
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  const [delegates, setDelegates] = useState<Delegate[]>([]);
  const [loading, setLoading] = useState(false);

  // Table filters
  const [searchQuery, setSearchQuery] = useState("");
  const [sectorFilter, setSectorFilter] = useState("ALL");
  const [designationFilter, setDesignationFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "CHECKED_IN" | "PENDING"
  >("ALL");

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

  const fetchDelegates = async () => {
    setLoading(true);
    try {
      const { data } = await supabase
        .from("delegates")
        .select("*")
        .order("created_at", { ascending: false });
      setDelegates((data as Delegate[]) || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authed) fetchDelegates();
  }, [authed]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const validUser = import.meta.env.VITE_ADMIN_USERID || "admin";
    const validPass = import.meta.env.VITE_ADMIN_PASSWORD || "ssfmavoor2026";
    if (userId === validUser && password === validPass) {
      sessionStorage.setItem("pts_admin_auth", "true");
      setAuthed(true);
      setLoginError("");
    } else {
      setLoginError("Invalid User ID or Password.");
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem("pts_admin_auth");
    setAuthed(false);
    setUserId("");
    setPassword("");
  };

  const stats = useMemo(() => {
    const total = delegates.length;
    const checkedIn = delegates.filter((d) => d.is_checked_in).length;
    const pending = total - checkedIn;
    const percentage = total > 0 ? Math.round((checkedIn / total) * 100) : 0;

    const sectorMap: Record<
      string,
      { sector: string; total: number; checkedIn: number; pending: number }
    > = {};
    SECTORS.forEach((s) => {
      sectorMap[s] = { sector: s, total: 0, checkedIn: 0, pending: 0 };
    });
    delegates.forEach((d) => {
      if (!sectorMap[d.sector]) {
        sectorMap[d.sector] = {
          sector: d.sector,
          total: 0,
          checkedIn: 0,
          pending: 0,
        };
      }
      sectorMap[d.sector].total += 1;
      if (d.is_checked_in) sectorMap[d.sector].checkedIn += 1;
      else sectorMap[d.sector].pending += 1;
    });

    const desMap: Record<
      string,
      { designation: string; checkedIn: number; pending: number }
    > = {};
    DESIGNATIONS.forEach((des) => {
      desMap[des] = { designation: des, checkedIn: 0, pending: 0 };
    });
    delegates.forEach((d) => {
      if (!desMap[d.designation]) {
        desMap[d.designation] = {
          designation: d.designation,
          checkedIn: 0,
          pending: 0,
        };
      }
      if (d.is_checked_in) desMap[d.designation].checkedIn += 1;
      else desMap[d.designation].pending += 1;
    });

    return {
      total,
      checkedIn,
      pending,
      percentage,
      sectorData: Object.values(sectorMap),
      designationData: Object.values(desMap),
    };
  }, [delegates]);

  const shareRegistrationWhatsApp = () => {
    const lines = stats.sectorData
      .map((s) => `• *${s.sector}*: ${s.total} Registered`)
      .join("\n");
    const msg = [
      `*SSF Mavoor Division — Prompting the soul*`,
      `📝 *Registration Status Update*`,
      ``,
      `👥 *Total Registered:* ${stats.total}`,
      ``,
      `*Sector-wise Breakdown:*`,
      lines,
    ].join("\n");
    window.open(
      `https://wa.me/?text=${encodeURIComponent(msg)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const shareCheckinWhatsApp = () => {
    const lines = stats.sectorData
      .map(
        (s) =>
          `• *${s.sector}*: ${s.checkedIn}/${s.total} Checked In (${
            s.total > 0 ? Math.round((s.checkedIn / s.total) * 100) : 0
          }%)`
      )
      .join("\n");
    const msg = [
      `*SSF Mavoor Division — Prompting the soul*`,
      `📊 *Live Check-in Statistics*`,
      ``,
      `✅ *Total Checked In:* ${stats.checkedIn} / ${stats.total} (${stats.percentage}%)`,
      `⏳ *Pending:* ${stats.pending}`,
      ``,
      `*Sector-wise Check-in Status:*`,
      lines,
    ].join("\n");
    window.open(
      `https://wa.me/?text=${encodeURIComponent(msg)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const filteredDelegates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return delegates.filter((d) => {
      if (sectorFilter !== "ALL" && d.sector !== sectorFilter) return false;
      if (designationFilter !== "ALL" && d.designation !== designationFilter)
        return false;
      if (statusFilter === "CHECKED_IN" && !d.is_checked_in) return false;
      if (statusFilter === "PENDING" && d.is_checked_in) return false;
      if (!q) return true;
      return (
        d.name.toLowerCase().includes(q) ||
        d.mobile.includes(q) ||
        d.sector.toLowerCase().includes(q) ||
        d.designation.toLowerCase().includes(q)
      );
    });
  }, [delegates, searchQuery, sectorFilter, designationFilter, statusFilter]);

  const exportExcel = () => {
    const rows = filteredDelegates.map((d, i) => ({
      "Sl No.": i + 1,
      Name: d.name,
      "Mobile Number": d.mobile,
      Sector: d.sector,
      Designation: d.designation,
      "Pass ID": d.pass_id,
      "Check-in Status": d.is_checked_in ? "Checked In" : "Pending",
      "Check-in Time": d.checked_in_at
        ? new Date(d.checked_in_at).toLocaleString()
        : "-",
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    ws["!cols"] = [
      { wch: 8 },
      { wch: 24 },
      { wch: 15 },
      { wch: 16 },
      { wch: 22 },
      { wch: 16 },
      { wch: 15 },
      { wch: 22 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Delegates");
    XLSX.writeFile(wb, "SSF_Mavoor_Prompting_The_Soul_Delegates.xlsx");
  };

  const pieData = [
    { name: "Checked In", value: stats.checkedIn, color: "#2F8F36" },
    { name: "Pending", value: stats.pending, color: "#D90D1E" },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md">
        <div className="flex h-16 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            {authed && (
              <button
                type="button"
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="lg:hidden p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                {sidebarOpen ? (
                  <X className="h-6 w-6" />
                ) : (
                  <Menu className="h-6 w-6" />
                )}
              </button>
            )}
            <Link to="/admin" className="flex items-baseline gap-1.5">
              <span className="font-cooper text-2xl text-[#246E29] dark:text-[#A6D92D]">
                {EVENT_INFO.orgShort}
              </span>
              <span className="text-base sm:text-lg font-bold">
                {EVENT_INFO.divisionName}
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden md:inline-block text-xs font-semibold px-2.5 py-1 rounded-full bg-[#D9EB26]/40 text-[#174C1E] dark:bg-emerald-950 dark:text-emerald-300">
              Prompting the soul
            </span>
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
              <h1 className="text-xl font-bold">Admin Portal Login</h1>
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
                Sign In
              </button>
            </form>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex relative">
          {sidebarOpen && (
            <div
              onClick={() => setSidebarOpen(false)}
              className="fixed inset-0 z-30 bg-black/50 lg:hidden"
            />
          )}

          {/* Sidebar */}
          <aside
            className={`fixed lg:sticky top-16 left-0 z-30 h-[calc(100vh-4rem)] w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between p-4 transition-transform ${
              sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
            }`}
          >
            <nav className="space-y-1.5">
              <button
                type="button"
                onClick={() => {
                  setActiveView("analytics");
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium cursor-pointer ${
                  activeView === "analytics"
                    ? "bg-[#246E29] text-white"
                    : "hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <BarChart3 className="h-4 w-4" />
                Analytics &amp; Stats
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveView("delegates");
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium cursor-pointer ${
                  activeView === "delegates"
                    ? "bg-[#246E29] text-white"
                    : "hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <Table className="h-4 w-4" />
                Registered Delegates
              </button>

              <Link
                to="/checkin"
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <QrCode className="h-4 w-4" />
                Check-in Scanner
              </Link>
            </nav>

            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </aside>

          {/* Main Workspace */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
            {activeView === "analytics" ? (
              <>
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                  <div>
                    <h1 className="text-2xl font-bold">
                      Registration &amp; Check-in Analytics
                    </h1>
                    <p className="text-sm text-slate-500">
                      Live sector and designation statistics
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={fetchDelegates}
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm font-medium cursor-pointer"
                    >
                      <RefreshCw
                        className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
                      />
                      Refresh
                    </button>

                    <button
                      type="button"
                      onClick={shareRegistrationWhatsApp}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold cursor-pointer"
                    >
                      <Share2 className="h-4 w-4" />
                      Share Registration Status
                    </button>

                    <button
                      type="button"
                      onClick={shareCheckinWhatsApp}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#246E29] hover:bg-[#1B551F] text-white text-xs sm:text-sm font-semibold cursor-pointer"
                    >
                      <Share2 className="h-4 w-4" />
                      Share Check-in Status
                    </button>
                  </div>
                </div>

                {/* KPI Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
                    <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                      <span>REGISTERED</span>
                      <Users className="h-4 w-4 text-blue-500" />
                    </div>
                    <p className="mt-2 text-3xl font-bold">{stats.total}</p>
                  </div>

                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
                    <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                      <span>CHECKED IN</span>
                      <UserCheck className="h-4 w-4 text-emerald-500" />
                    </div>
                    <p className="mt-2 text-3xl font-bold text-emerald-600">
                      {stats.checkedIn}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
                    <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                      <span>PENDING</span>
                      <Clock className="h-4 w-4 text-[#D90D1E]" />
                    </div>
                    <p className="mt-2 text-3xl font-bold text-[#D90D1E]">
                      {stats.pending}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
                    <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                      <span>TURNOUT</span>
                      <Percent className="h-4 w-4 text-purple-500" />
                    </div>
                    <p className="mt-2 text-3xl font-bold">
                      {stats.percentage}%
                    </p>
                  </div>
                </div>

                {/* Charts */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <h2 className="font-semibold mb-4">Check-in Ratio</h2>
                    <div className="h-64">
                      {stats.total === 0 ? (
                        <div className="h-full flex items-center justify-center text-sm text-slate-400">
                          No registrations yet
                        </div>
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={pieData}
                              dataKey="value"
                              nameKey="name"
                              innerRadius={55}
                              outerRadius={85}
                              paddingAngle={4}
                            >
                              {pieData.map((entry, idx) => (
                                <Cell key={idx} fill={entry.color} />
                              ))}
                            </Pie>
                            <Tooltip />
                            <Legend />
                          </PieChart>
                        </ResponsiveContainer>
                      )}
                    </div>
                  </div>

                  <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <h2 className="font-semibold mb-4">
                      Sector-wise Breakdown
                    </h2>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={stats.sectorData}>
                          <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                          <XAxis dataKey="sector" tick={{ fontSize: 12 }} />
                          <YAxis allowDecimals={false} />
                          <Tooltip />
                          <Legend />
                          <Bar
                            dataKey="checkedIn"
                            name="Checked In"
                            fill="#2F8F36"
                            radius={[4, 4, 0, 0]}
                          />
                          <Bar
                            dataKey="pending"
                            name="Pending"
                            fill="#D90D1E"
                            radius={[4, 4, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                {/* Designation Chart + Sector Table */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <h2 className="font-semibold mb-4">
                      Designation-wise Breakdown
                    </h2>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={stats.designationData} layout="vertical">
                          <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                          <XAxis type="number" allowDecimals={false} />
                          <YAxis
                            type="category"
                            dataKey="designation"
                            width={135}
                            tick={{ fontSize: 11 }}
                          />
                          <Tooltip />
                          <Legend />
                          <Bar
                            dataKey="checkedIn"
                            name="Checked In"
                            fill="#2F8F36"
                            radius={[0, 4, 4, 0]}
                          />
                          <Bar
                            dataKey="pending"
                            name="Pending"
                            fill="#94a3b8"
                            radius={[0, 4, 4, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 overflow-x-auto">
                    <h2 className="font-semibold mb-4">Sector Summary</h2>
                    <table className="w-full text-sm text-left">
                      <thead className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
                        <tr>
                          <th className="py-2 pr-3">Sector</th>
                          <th className="py-2 px-2 text-center">Registered</th>
                          <th className="py-2 px-2 text-center">Checked In</th>
                          <th className="py-2 pl-2 text-right">Turnout</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {stats.sectorData.map((s) => {
                          const pct =
                            s.total > 0
                              ? Math.round((s.checkedIn / s.total) * 100)
                              : 0;
                          return (
                            <tr key={s.sector}>
                              <td className="py-2.5 pr-3 font-medium">
                                {s.sector}
                              </td>
                              <td className="py-2.5 px-2 text-center">
                                {s.total}
                              </td>
                              <td className="py-2.5 px-2 text-center text-emerald-600 font-semibold">
                                {s.checkedIn}
                              </td>
                              <td className="py-2.5 pl-2 text-right">
                                <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                                  {pct}%
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <h1 className="text-2xl font-bold">
                      Registered Delegates ({filteredDelegates.length})
                    </h1>
                    <p className="text-sm text-slate-500">
                      Search, filter, and export attendance to Excel
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={fetchDelegates}
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm cursor-pointer"
                    >
                      <RefreshCw
                        className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
                      />
                      Refresh
                    </button>
                    <button
                      type="button"
                      onClick={exportExcel}
                      disabled={filteredDelegates.length === 0}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#246E29] hover:bg-[#1B551F] disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
                    >
                      <Download className="h-4 w-4" />
                      Export Excel
                    </button>
                  </div>
                </div>

                {/* Filters */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col md:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search name, mobile, sector, designation..."
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-10 pr-4 py-2 text-sm focus:outline-none"
                    />
                  </div>

                  <select
                    value={sectorFilter}
                    onChange={(e) => setSectorFilter(e.target.value)}
                    className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
                  >
                    <option value="ALL">All Sectors</option>
                    {SECTORS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>

                  <select
                    value={designationFilter}
                    onChange={(e) => setDesignationFilter(e.target.value)}
                    className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
                  >
                    <option value="ALL">All Designations</option>
                    {DESIGNATIONS.map((des) => (
                      <option key={des} value={des}>
                        {des}
                      </option>
                    ))}
                  </select>

                  <select
                    value={statusFilter}
                    onChange={(e) =>
                      setStatusFilter(
                        e.target.value as "ALL" | "CHECKED_IN" | "PENDING"
                      )
                    }
                    className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
                  >
                    <option value="ALL">All Status</option>
                    <option value="CHECKED_IN">Checked In</option>
                    <option value="PENDING">Pending</option>
                  </select>
                </div>

                {/* Table */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto shadow-sm">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-xs uppercase text-slate-600 dark:text-slate-300">
                      <tr>
                        <th className="py-3.5 px-4 w-12">Sl</th>
                        <th className="py-3.5 px-4">Name</th>
                        <th className="py-3.5 px-4">Mobile</th>
                        <th className="py-3.5 px-4">Sector</th>
                        <th className="py-3.5 px-4">Designation</th>
                        <th className="py-3.5 px-4">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {filteredDelegates.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="py-10 text-center text-slate-400"
                          >
                            No records found.
                          </td>
                        </tr>
                      ) : (
                        filteredDelegates.map((d, idx) => (
                          <tr key={d.id}>
                            <td className="py-3 px-4 font-semibold text-slate-500">
                              {idx + 1}
                            </td>
                            <td className="py-3 px-4 font-semibold">{d.name}</td>
                            <td className="py-3 px-4 font-mono text-xs">
                              {d.mobile}
                            </td>
                            <td className="py-3 px-4">{d.sector}</td>
                            <td className="py-3 px-4 text-xs font-medium">
                              {d.designation}
                            </td>
                            <td className="py-3 px-4">
                              {d.is_checked_in ? (
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                                  <CheckCircle2 className="h-4 w-4" />
                                  Checked In
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600">
                                  <Clock className="h-3.5 w-3.5" />
                                  Pending
                                </span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </main>
        </div>
      )}
    </div>
  );
}