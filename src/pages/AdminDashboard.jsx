import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  collection, getDocs, query, orderBy, doc, updateDoc, serverTimestamp
} from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";
import { supabase } from "@/integrations/supabase/client";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import { motion, AnimatePresence } from "framer-motion";
import useTheme from "@/hooks/useTheme";
import { validDs, detectExtension, fillWithExtension } from "@/lib/ds160Extension";
import {
  Shield, CheckCircle, Home, AlertTriangle, User,
  Phone, Loader2, RefreshCw, MessageSquare, Mail, Users,
  BookOpen, Globe, GraduationCap, Search, Download, Briefcase, LogOut, Sun, Moon, FileText, Copy, Check, Play, ExternalLink
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableHeader, TableRow, TableHead, TableBody, TableCell
} from "@/components/ui/table";

/* Admin password gate removed — auth is handled by EmployerLoginRegister */

/* ──────────────────────────────────────────────
   Tab content transition wrapper
   ────────────────────────────────────────────── */
const TabPanel = ({ children, tabKey }) => (
  <AnimatePresence mode="wait">
    <motion.div
      key={tabKey}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.3, ease: "easeInOut" }}
    >
      {children}
    </motion.div>
  </AnimatePresence>
);

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [authenticated, setAuthenticated] = useState(true);

  const [activeTab, setActiveTab] = useState("hq");
  const [ds160Refresh, setDs160Refresh] = useState(0);
  const [isDark, setIsDark] = useTheme(); // follows the device setting; the header switch overrides it

  /* ── Firebase state (HQ Command) ── */
  const [posts, setPosts] = useState([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [verifying, setVerifying] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [tasksLoading, setTasksLoading] = useState(true);

  /* ── Supabase state (Visa Experiences) ── */
  const [visaExperiencesData, setVisaExperiencesData] = useState([]);
  const [visaExperiencesLoading, setVisaExperiencesLoading] = useState(false);
  const [verifyingExp, setVerifyingExp] = useState(null);

  /* ── Supabase state (Recruitment) ── */
  const [studentsData, setStudentsData] = useState([]);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [studentsSearch, setStudentsSearch] = useState("");
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [docLoading, setDocLoading] = useState(false);

  /* ── Supabase state (Visas) ── */
  const [visaData, setVisaData] = useState([]);
  const [visaLoading, setVisaLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  /* ── Supabase state (Enquiries) ── */
  const [enquiriesData, setEnquiriesData] = useState([]);
  const [enquiriesLoading, setEnquiriesLoading] = useState(false);
  const [enquiriesSearch, setEnquiriesSearch] = useState("");

  /* ── Mobile detection ── */
  const [isMobile, setIsMobile] = useState(
    typeof window !== "undefined" ? window.innerWidth < 640 : false
  );
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  /* ──────────────── LOGOUT ──────────────── */
  const handleLogout = async () => {
    try { await supabase.auth.signOut(); } catch (e) { console.error(e); }
    localStorage.clear();
    sessionStorage.clear();
    navigate("/employer-login", { replace: true });
  };

  /* ──────────────── FIREBASE FETCHES ──────────────── */
  const fetchPosts = async () => {
    setPostsLoading(true);
    try {
      const q = query(collection(db, "posts"), orderBy("createdAt", "desc"));
      const snap = await getDocs(q);
      setPosts(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) { console.error(e); }
    finally { setPostsLoading(false); }
  };

  const fetchTasks = async () => {
    setTasksLoading(true);
    try {
      const q = query(collection(db, "employee_tasks"), orderBy("createdAt", "desc"));
      const snap = await getDocs(q);
      setTasks(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) { console.error(e); }
    finally { setTasksLoading(false); }
  };

  /* ──────────────── SUPABASE FETCHES ──────────────── */
  const fetchStudents = async () => {
    setStudentsLoading(true);
    try {
      const { data, error } = await supabase.from("Studentpersonaldata").select("*");
      setStudentsData(!error && data ? data : []);
    } catch { setStudentsData([]); }
    finally { setStudentsLoading(false); }
  };

  const fetchVisas = async () => {
    setVisaLoading(true);
    try {
      const { data, error } = await supabase.from("Visaappointments").select("*");
      setVisaData(!error && Array.isArray(data) ? data : []);
    } catch { setVisaData([]); }
    finally { setVisaLoading(false); }
  };

  const fetchVisaExperiences = async () => {
    setVisaExperiencesLoading(true);
    try {
      const { data, error } = await supabase.from("VisaExperiences").select("*").order("id", { ascending: false });
      setVisaExperiencesData(!error && data ? data : []);
    } catch { setVisaExperiencesData([]); }
    finally { setVisaExperiencesLoading(false); }
  };

  const fetchEnquiries = async () => {
    setEnquiriesLoading(true);
    try {
      const { data, error } = await supabase.from("PersonalisedGuidance").select("*");
      if (error) { console.error("Enquiries fetch error:", error); setEnquiriesData([]); }
      else setEnquiriesData(Array.isArray(data) ? data : []);
    } catch (e) { console.error("Enquiries fetch exception:", e); setEnquiriesData([]); }
    finally { setEnquiriesLoading(false); }
  };

  /* ── Fetch all on initial auth ── */
  useEffect(() => {
    if (authenticated) { fetchPosts(); fetchTasks(); fetchStudents(); fetchVisas(); fetchVisaExperiences(); fetchEnquiries(); }
  }, [authenticated]);

  const refreshAll = () => { fetchPosts(); fetchTasks(); fetchStudents(); fetchVisas(); fetchVisaExperiences(); fetchEnquiries(); setDs160Refresh((n) => n + 1); };

  /* ──────────────── FIREBASE ACTIONS ──────────────── */
  const handleVerify = async (postId) => {
    setVerifying(postId);
    try {
      await updateDoc(doc(db, "posts", postId), {
        verified: true, verifiedAt: serverTimestamp(), verifiedBy: "employee",
      });
      setPosts(prev => prev.map(p => (p.id === postId ? { ...p, verified: true } : p)));
    } catch (e) { console.error(e); }
    finally { setVerifying(null); }
  };

  const handleVerifyVisaExperience = async (id) => {
    setVerifyingExp(id);
    try {
      const { error } = await supabase.from("VisaExperiences").update({ verified: true }).eq("id", id);
      if (!error) setVisaExperiencesData(prev => prev.map(e => e.id === id ? { ...e, verified: true } : e));
    } catch (e) { console.error(e); }
    finally { setVerifyingExp(null); }
  };

  
  const handleTaskStatus = async (taskId, newStatus) => {
    const processMap = { in_progress: "in-progress", done: "completed" };
    const processStatus = processMap[newStatus] || newStatus;
    try {
      await updateDoc(doc(db, "employee_tasks", taskId), { status: newStatus, processStatus });
      setTasks(prev => prev.map(t => (t.id === taskId ? { ...t, status: newStatus, processStatus } : t)));
    } catch (e) { console.error(e); }
  };

  /* ──────────────── SUPABASE ACTIONS ──────────────── */
  const downloadStudentDocuments = async (student) => {
    setDocLoading(true);
    setSelectedStudent(student);

    const { data, error } = await supabase
      .from("student_documents")
      .select("*")
      .ilike("student_email", (student.Email || "").trim());

    if (error || !data || data.length === 0) {
      alert("No documents found for this student.");
      setDocLoading(false);
      return;
    }

    const zip = new JSZip();
    await Promise.all(
      data.map(async (d) => {
        try {
          const { data: fileData, error: fileError } = await supabase
            .storage.from("student-documents").download(d.file_path);
          if (fileError || !fileData) return;
          let blob = fileData instanceof Blob ? fileData
            : (fileData instanceof Response && fileData.body) ? await fileData.blob() : null;
          if (blob && blob.size > 0) {
            zip.file(d.file_name || d.document_type || d.file_path.split("/").pop(), blob);
          }
        } catch (err) { console.error("Error fetching file:", d.file_path, err); }
      })
    );

    try {
      const content = await zip.generateAsync({ type: "blob" });
      saveAs(
        content,
        `${student?.["First Name"] || "student"}_${student?.["Last Name"] || ""}_documents.zip`
      );
    } catch (err) { console.error("Error generating zip:", err); }
    finally { setDocLoading(false); }
  };

  const formatCell = (val) => {
    if (val === null || val === undefined || val === "") return "—";
    if (typeof val === "string" && (/\d{4}-\d{2}-\d{2}T|\d{4}-\d{2}-\d{2}/).test(val)) {
      const d = new Date(val);
      if (!Number.isNaN(d.getTime())) return d.toLocaleString();
    }
    if (typeof val === "object") { try { return JSON.stringify(val); } catch { return String(val); } }
    if (typeof val === "boolean") return val ? "Yes" : "No";
    return String(val);
  };

  const exportStudentsAsCSV = () => {
    if (!studentsData || studentsData.length === 0) { alert("No student data to download."); return; }
    const cols = Array.from(new Set(studentsData.flatMap(Object.keys)));
    const escapeCsv = (val) => {
      if (val === null || val === undefined) return "";
      const str = typeof val === "object" ? JSON.stringify(val) : String(val);
      return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
    };
    const csv = [cols.map(escapeCsv).join(","), ...studentsData.map(row => cols.map(col => escapeCsv(row[col])).join(","))].join("\r\n");
    saveAs(new Blob([csv], { type: "text/csv;charset=utf-8;" }), `students_${new Date().toISOString().slice(0, 10)}.csv`);
  };

  const exportVisasAsCSV = () => {
    const cols = Array.from(new Set(visaData.flatMap(Object.keys)));
    const escapeCsv = (val) => {
      if (val === null || val === undefined) return "";
      const str = typeof val === "object" ? JSON.stringify(val) : String(val);
      return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
    };
    const csv = [cols.map(escapeCsv).join(","), ...visaData.map(row => cols.map(col => escapeCsv(row[col])).join(","))].join("\r\n");
    saveAs(new Blob([csv], { type: "text/csv;charset=utf-8;" }), `visa_applications_${new Date().toISOString().slice(0, 10)}.csv`);
  };

  const exportEnquiriesAsCSV = () => {
    if (!enquiriesData || enquiriesData.length === 0) { alert("No enquiry data to download."); return; }
    const cols = Array.from(new Set(enquiriesData.flatMap(Object.keys)));
    const escapeCsv = (val) => {
      if (val === null || val === undefined) return "";
      const str = typeof val === "object" ? JSON.stringify(val) : String(val);
      return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
    };
    const csv = [cols.map(escapeCsv).join(","), ...enquiriesData.map(row => cols.map(col => escapeCsv(row[col])).join(","))].join("\r\n");
    saveAs(new Blob([csv], { type: "text/csv;charset=utf-8;" }), `enquiries_${new Date().toISOString().slice(0, 10)}.csv`);
  };

  /* ──────────────── COMPUTED ──────────────── */
  const unverifiedPosts = posts.filter(p => !p.verified);
  const verifiedPosts = posts.filter(p => p.verified);
  const visaCols = visaData.length ? Array.from(new Set(visaData.flatMap(Object.keys))) : [];

  const filteredStudents = studentsData.filter(s => {
    const q = studentsSearch.trim().toLowerCase();
    if (!q) return true;
    return Object.values(s).some(v => (v == null ? "" : String(v)).toLowerCase().includes(q));
  });

  const filteredVisa = visaData.filter((row) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return Object.values(row).some(v => (v == null ? "" : String(v)).toLowerCase().includes(q));
  });

  const filteredEnquiries = enquiriesData.filter((row) => {
    const q = enquiriesSearch.trim().toLowerCase();
    if (!q) return true;
    return Object.values(row).some(v => (v == null ? "" : String(v)).toLowerCase().includes(q));
  });
  const enquiryCols = enquiriesData.length ? Array.from(new Set(enquiriesData.flatMap(Object.keys))) : [];

  /* ════════════════════════════════════════════
     UNIFIED DASHBOARD
     ════════════════════════════════════════════ */
  const tabs = [
    { id: "hq", label: "Communities", icon: <Shield size={16} /> },
    { id: "recruitment", label: "Students", icon: <Users size={16} /> },
    { id: "visas", label: "Visas", icon: <Globe size={16} /> },
    { id: "enquiries", label: "Enquiries", icon: <Mail size={16} /> },
    { id: "ds160", label: "DS-160", icon: <FileText size={16} /> },
  ];

  const statCards = [
    { label: "Pending Review", value: visaExperiencesData.filter(e => !e.verified).length, color: "text-amber-600 dark:text-amber-400", icon: <AlertTriangle size={16} />, tab: "hq" },
    { label: "Verified", value: visaExperiencesData.filter(e => e.verified).length, color: "text-emerald-600 dark:text-emerald-400", icon: <CheckCircle size={16} />, tab: "hq" },
    { label: "Total Experiences", value: visaExperiencesData.length, color: "text-blue-600 dark:text-blue-400", icon: <MessageSquare size={16} />, tab: "hq" },
    { label: "Accommodation Tasks", value: tasks.length, color: "text-violet-600 dark:text-violet-400", icon: <Home size={16} />, tab: "hq" },
    { label: "Students", value: studentsData.length, color: "text-cyan-600 dark:text-cyan-400", icon: <GraduationCap size={16} />, tab: "recruitment" },
    { label: "Visa Apps", value: visaData.length, color: "text-rose-600 dark:text-rose-400", icon: <Briefcase size={16} />, tab: "visas" },
    { label: "Enquiries", value: enquiriesData.length, color: "text-amber-600 dark:text-amber-400", icon: <Mail size={16} />, tab: "enquiries" },
  ];

  return (
    <div className="ad-shell">
    <div className="min-h-screen text-slate-800 dark:text-slate-200 font-sans antialiased overflow-x-hidden" style={{background:'var(--ad-page)'}}>
      <style>{`
        @keyframes sp-flag-bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-2px); } }
        @keyframes ad-float{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-22px) scale(1.04)}}
        .sp-redflag-chip { animation: sp-flag-bob 2s ease-in-out infinite; }
        .ad-root table th { color: var(--ad-th) !important; }
        .ad-root .force-light-text { color: white !important; }
        /* Light by default; dark when <html> has the "dark" class (device setting or the switch). */
        .ad-shell { --ad-page: linear-gradient(135deg,#f5f3ff 0%,#eef2ff 35%,#e0f2fe 70%,#f8fafc 100%); --ad-glass: rgba(255,255,255,0.72);
          --ad-glass-2: rgba(255,255,255,0.85); --ad-thead: rgba(248,250,252,0.96); --ad-muted: #64748b;
          --ad-logo-1: linear-gradient(135deg,#0f172a 0%,#312e81 55%,#1e3a8a 100%); --ad-orbs: 0.35; --ad-badge: #4338ca; --ad-th: #64748b; }
        .dark .ad-shell { --ad-page: linear-gradient(135deg,#06001a 0%,#130038 30%,#0d1b4b 65%,#040e28 100%); --ad-glass: rgba(255,255,255,0.05);
          --ad-glass-2: rgba(255,255,255,0.07); --ad-thead: rgba(10,5,35,0.92); --ad-muted: rgba(148,163,184,0.5);
          --ad-logo-1: linear-gradient(135deg,#ffffff 0%,#c7d2fe 40%,#93c5fd 100%); --ad-orbs: 1; --ad-badge: #a5b4fc; --ad-th: rgba(148,163,184,0.8); }
        .ad-shell .ad-orbs { opacity: var(--ad-orbs); }
        .ad-shell .ad-glass-card { box-shadow: 0 1px 2px rgba(15,23,42,0.04); }
      `}</style>
      <div className="ad-orbs fixed inset-0 overflow-hidden pointer-events-none z-0" aria-hidden="true">
        <div className="absolute -top-56 -left-56 w-[750px] h-[750px] rounded-full" style={{background:'radial-gradient(circle,rgba(139,92,246,0.38) 0%,transparent 65%)',animation:'ad-float 18s ease-in-out infinite'}} />
        <div className="absolute top-1/3 -right-56 w-[600px] h-[600px] rounded-full" style={{background:'radial-gradient(circle,rgba(37,99,235,0.30) 0%,transparent 65%)',animation:'ad-float 22s ease-in-out infinite',animationDelay:'-8s'}} />
        <div className="absolute -bottom-56 left-1/3 w-[550px] h-[550px] rounded-full" style={{background:'radial-gradient(circle,rgba(8,145,178,0.24) 0%,transparent 65%)',animation:'ad-float 26s ease-in-out infinite',animationDelay:'-14s'}} />
        <div className="absolute top-2/3 left-1/5 w-[350px] h-[350px] rounded-full" style={{background:'radial-gradient(circle,rgba(236,72,153,0.16) 0%,transparent 65%)',animation:'ad-float 20s ease-in-out infinite',animationDelay:'-5s'}} />
      </div>

      <div className="relative z-10 w-full max-w-7xl mx-auto px-3 sm:px-6 py-6 sm:py-12 ad-root">
        {/* ── Header ── */}
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4 mb-8 sm:mb-12">
          <div className="flex items-center gap-3">
            <div>
              <div className="flex items-center gap-0 select-none">
                <span className="font-black tracking-tight" style={{fontSize:'clamp(1.4rem,4vw,2.1rem)',background:'var(--ad-logo-1)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',backgroundClip:'text',letterSpacing:'-0.03em'}}>Slot</span>
                <span className="font-black tracking-tight" style={{fontSize:'clamp(1.4rem,4vw,2.1rem)',background:'linear-gradient(135deg,#67e8f9 0%,#38bdf8 50%,#818cf8 100%)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',backgroundClip:'text',letterSpacing:'-0.03em'}}>Pilot</span>
                <span className="ml-2 self-center px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-widest border" style={{background:'rgba(99,102,241,0.2)',borderColor:'rgba(99,102,241,0.35)',color:'var(--ad-badge)'}}>Admin</span>
              </div>
              <p className="text-[10px] font-bold uppercase tracking-widest mt-0.5" style={{color:'var(--ad-muted)'}}>Management Console</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setIsDark((d) => !d)}
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              title={isDark ? "Light mode" : "Dark mode"}
              className="p-2.5 sm:p-3 border border-slate-900/10 dark:border-white/10 rounded-xl sm:rounded-2xl backdrop-blur-md hover:bg-slate-900/5 dark:hover:bg-white/10 transition-all shadow-sm min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-600 dark:text-slate-300"
              style={{background:'var(--ad-glass-2)'}}
            >
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={refreshAll}
              className="p-2.5 sm:p-3 border border-slate-900/10 dark:border-white/10 rounded-xl sm:rounded-2xl backdrop-blur-md hover:bg-slate-900/5 dark:hover:bg-white/10 transition-all shadow-sm min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-600 dark:text-slate-300"
            style={{background:'var(--ad-glass-2)'}}
            >
              <RefreshCw size={18} />
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleLogout}
              className="flex items-center gap-2 px-3 sm:px-4 py-2.5 sm:py-3 border border-red-500/25 rounded-xl sm:rounded-2xl backdrop-blur-md hover:bg-red-500/20 transition-all min-h-[44px] text-red-400 font-bold text-xs sm:text-sm uppercase tracking-wider"
            style={{background:'rgba(239,68,68,0.10)'}}
            >
              <LogOut size={16} />
              <span className="hidden sm:inline">Logout</span>
            </motion.button>
          </div>
        </header>

        {/* ── Tab Navigation ── */}
        <nav aria-label="Admin sections" className="flex p-1 sm:p-1.5 border border-slate-900/10 dark:border-white/10 rounded-2xl sm:rounded-[2rem] mb-8 sm:mb-10 max-w-full w-fit mx-auto overflow-x-auto shadow-2xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" style={{background:'var(--ad-glass)',backdropFilter:'blur(24px)'}}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex-none whitespace-nowrap px-3 sm:px-8 py-2.5 sm:py-3 rounded-xl sm:rounded-[1.5rem] flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-bold transition-all duration-500 min-h-[44px] ${
                activeTab === tab.id
                  ? "text-white"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              {activeTab === tab.id && (
                <motion.div
                  layoutId="hqTab"
                  className="absolute inset-0 rounded-xl sm:rounded-[1.5rem] shadow-[0_0_24px_rgba(99,102,241,0.45)]"
                  style={{background:'linear-gradient(135deg,#4f46e5 0%,#2563eb 55%,#0891b2 100%)'}}
                  transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                />
              )}
              <span className="relative z-10">{tab.icon}</span>
              <span className="relative z-10">{tab.label}</span>
            </button>
          ))}
        </nav>

        {/* ── Combined Stats Row ── */}
        <motion.div
          layout
          className={`mb-8 sm:mb-10 ${
            activeTab === "hq"
              ? "grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4"
              : "flex justify-center"
          }`}
        >
          <AnimatePresence mode="popLayout">
            {statCards
              .filter((s) => s.tab === activeTab)
              .map((s) => (
                <motion.div
                  layout
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ duration: 0.3 }}
                  key={s.label}
                  className={`border border-slate-900/10 dark:border-white/10 rounded-xl sm:rounded-2xl p-3 sm:p-5 text-center shadow-sm backdrop-blur-sm ${
                    activeTab !== "hq" ? "w-full max-w-sm" : ""
                  }`}
                  style={{background:'var(--ad-glass)'}}
                >
                  <div className={`flex justify-center mb-1.5 sm:mb-2 ${s.color}`}>{s.icon}</div>
                  <p className="font-black text-slate-900 dark:text-white" style={{ fontSize: "clamp(1.25rem, 3vw, 1.875rem)" }}>{s.value}</p>
                  <p className="text-[9px] sm:text-[10px] text-slate-600 dark:text-slate-400 font-bold uppercase tracking-widest mt-0.5 sm:mt-1">{s.label}</p>
                </motion.div>
              ))}
          </AnimatePresence>
        </motion.div>

        {/* ════════════════ TAB CONTENT ════════════════ */}

        {/* ── HQ COMMAND ── */}
        {activeTab === "hq" && (
          <TabPanel tabKey="hq">
            {/* Sub-section toggle for Verify / Stays */}
            <HqCommandTab
              visaExperiencesData={visaExperiencesData}
              visaExperiencesLoading={visaExperiencesLoading}
              verifyingExp={verifyingExp}
              handleVerifyVisaExperience={handleVerifyVisaExperience}
              tasks={tasks}
              tasksLoading={tasksLoading}
              handleTaskStatus={handleTaskStatus}
            />
          </TabPanel>
        )}

        {/* ── RECRUITMENT ── */}
        {activeTab === "recruitment" && (
          <TabPanel tabKey="recruitment">
            <RecruitmentTab
              studentsLoading={studentsLoading}
              studentsData={studentsData}
              filteredStudents={filteredStudents}
              studentsSearch={studentsSearch}
              setStudentsSearch={setStudentsSearch}
              exportStudentsAsCSV={exportStudentsAsCSV}
              downloadStudentDocuments={downloadStudentDocuments}
              docLoading={docLoading}
              selectedStudent={selectedStudent}
              fetchStudents={fetchStudents}
              isMobile={isMobile}
            />
          </TabPanel>
        )}

        {/* ── VISAS ── */}
        {activeTab === "visas" && (
          <TabPanel tabKey="visas">
            <VisasTab
              visaData={visaData}
              visaLoading={visaLoading}
              visaCols={visaCols}
              filteredVisa={filteredVisa}
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              exportVisasAsCSV={exportVisasAsCSV}
              formatCell={formatCell}
              fetchVisas={fetchVisas}
              isMobile={isMobile}
            />
          </TabPanel>
        )}

        {/* ── DS-160 ── */}
        {activeTab === "ds160" && (
          <TabPanel tabKey="ds160">
            <Ds160Tab refreshKey={ds160Refresh} />
          </TabPanel>
        )}

        {/* ── ENQUIRIES ── */}
        {activeTab === "enquiries" && (
          <TabPanel tabKey="enquiries">
            <EnquiriesTab
              enquiriesData={enquiriesData}
              enquiriesLoading={enquiriesLoading}
              filteredEnquiries={filteredEnquiries}
              enquiryCols={enquiryCols}
              enquiriesSearch={enquiriesSearch}
              setEnquiriesSearch={setEnquiriesSearch}
              exportEnquiriesAsCSV={exportEnquiriesAsCSV}
              formatCell={formatCell}
              fetchEnquiries={fetchEnquiries}
              isMobile={isMobile}
            />
          </TabPanel>
        )}
      </div>
    </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════
   HQ COMMAND TAB (Verify Posts + Stays Tasks)
   ═══════════════════════════════════════════════ */
const HqCommandTab = ({
  visaExperiencesData, visaExperiencesLoading, verifyingExp, handleVerifyVisaExperience,
  tasks, tasksLoading, handleTaskStatus
}) => {
  const [hqView, setHqView] = useState("verify");

  return (
    <div>
      {/* Sub-nav */}
      <div className="flex gap-2 mb-6">
        {[{id:"verify",label:"Visa Experiences",icon:<CheckCircle size={14}/>},{id:"tasks",label:"Accommodation",icon:<Home size={14}/>}].map((sub)=>(
          <button key={sub.id} onClick={()=>setHqView(sub.id)}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all min-h-[44px] border ${
              hqView===sub.id
                ?"text-white border-indigo-500/60 shadow-lg shadow-indigo-500/25"
                :"text-slate-600 dark:text-slate-400 border-slate-900/10 dark:border-white/10 hover:bg-slate-900/5 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white"
            }`}
            style={hqView===sub.id?{background:'linear-gradient(135deg,#4f46e5,#2563eb)'}:{background:'var(--ad-glass)'}}>
            {sub.icon}{sub.label}
          </button>
        ))}
      </div>

      {/* Visa Experiences */}
      {hqView === "verify" && (
        <div className="space-y-3 sm:space-y-4">
          {visaExperiencesLoading ? (
            <div className="flex items-center justify-center py-16 sm:py-20">
              <Loader2 className="animate-spin text-blue-500" size={32} />
            </div>
          ) : visaExperiencesData.filter(e => !e.verified).length === 0 ? (
            <div className="text-center py-16 sm:py-20">
              <CheckCircle size={48} className="mx-auto text-emerald-500/30 mb-4" />
              <p className="text-slate-500 font-semibold">All experiences verified!</p>
            </div>
          ) : (
            <AnimatePresence>
              {visaExperiencesData.filter(e => !e.verified).map((exp, idx) => (
                <motion.div
                  key={exp.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -100 }}
                  transition={{ delay: idx * 0.04 }}
                  className="border border-slate-900/10 dark:border-white/10 p-4 sm:p-6 rounded-xl sm:rounded-[2rem] hover:bg-slate-900/5 dark:hover:bg-white/5 transition-all duration-300 flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-4 shadow-sm backdrop-blur-sm"
                  style={{background:'var(--ad-glass)'}}
                >
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2.5 py-1 bg-emerald-500/10 text-emerald-400 rounded-full text-[9px] font-black uppercase tracking-widest border border-emerald-500/20">
                        {exp.VisaType || "Unknown Visa"}
                      </span>
                      <span className={`px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border ${
                        exp.VisaStatus === "approved"
                          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                          : "bg-red-500/10 text-red-400 border-red-500/20"
                      }`}>
                        {exp.VisaStatus === "approved" ? "✓ Approved" : "✗ Rejected"}
                      </span>
                      <span className="px-2.5 py-1 bg-slate-500/10 text-slate-600 dark:text-slate-400 rounded-full text-[9px] font-bold uppercase tracking-widest border border-slate-900/10 dark:border-white/10">
                        {exp.InterviewPlace || "—"}
                      </span>
                    </div>
                    <p className="text-slate-900 dark:text-white font-bold text-sm sm:text-base">
                      {exp.VisaType} Visa — {exp.InterviewPlace}
                    </p>
                    <p className="text-slate-600 dark:text-slate-400 text-xs sm:text-sm line-clamp-3 leading-relaxed">
                      {exp.Experience}
                    </p>
                  </div>

                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.92 }}
                    disabled={verifyingExp === exp.id}
                    onClick={() => handleVerifyVisaExperience(exp.id)}
                    className="flex-shrink-0 px-5 sm:px-6 py-2.5 sm:py-3 text-white rounded-xl sm:rounded-2xl font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/25 transition-all disabled:opacity-50 min-h-[44px] min-w-[44px] w-full sm:w-auto"
                    style={{background:'linear-gradient(135deg,#4f46e5,#2563eb)'}}
                  >
                    {verifyingExp === exp.id ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <CheckCircle size={16} />
                    )}
                    Verify
                  </motion.button>
                </motion.div>
              ))}
            </AnimatePresence>
          )}
        </div>
      )}

      {/* Stays Tasks */}
      {hqView === "tasks" && (
        <div className="space-y-3 sm:space-y-4">
          {tasksLoading ? (
            <div className="flex items-center justify-center py-16 sm:py-20">
              <Loader2 className="animate-spin text-blue-500" size={32} />
            </div>
          ) : tasks.length === 0 ? (
            <div className="text-center py-16 sm:py-20">
              <Home size={48} className="mx-auto text-blue-500/20 mb-4" />
              <p className="text-slate-500 font-semibold">No stays tasks yet</p>
            </div>
          ) : (
            <AnimatePresence>
              {[...tasks]
                .sort((a, b) => {
                  const aReopen = a.isReopen ? 1 : 0;
                  const bReopen = b.isReopen ? 1 : 0;
                  if (aReopen !== bReopen) return bReopen - aReopen;
                  return 0;
                })
                .map((task, idx) => (
                <motion.div
                  key={task.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04 }}
                  className="border border-slate-900/10 dark:border-white/10 p-4 sm:p-6 rounded-xl sm:rounded-[2rem] hover:bg-slate-900/5 dark:hover:bg-white/5 transition-all duration-300 shadow-sm backdrop-blur-sm"
                  style={{background:'var(--ad-glass)'}}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 sm:gap-3 mb-2 sm:mb-3 flex-wrap">
                        <span className={`px-2.5 sm:px-3 py-1 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-widest border ${
                          task.processStatus === "completed" || task.status === "done"
                            ? "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20"
                            : task.processStatus === "in-progress" || task.status === "in_progress"
                            ? "bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-500/20"
                            : task.processStatus === "re-opened"
                            ? "bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 border-red-200 dark:border-red-500/20"
                            : "bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-500/20"
                        }`}>
                          {task.processStatus || task.status || "pending"}
                        </span>
                        {task.isReopen && (
                          <span className="sp-redflag-chip px-2.5 sm:px-3 py-1 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-widest border bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/25 flex items-center gap-1">
                            <AlertTriangle size={10} /> High Priority
                          </span>
                        )}
                        <span className="text-[9px] sm:text-[10px] text-slate-600 dark:text-slate-400 dark:text-slate-600 font-bold uppercase tracking-widest">
                          Secure a Room
                        </span>
                      </div>

                      <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mb-1.5 sm:mb-2">{task.postTitle||"Room Request"}</h3>

                      <div className="space-y-1.5 sm:space-y-2">
                        <div className="flex items-center gap-2 text-xs sm:text-sm">
                          <User size={14} className="text-blue-500 dark:text-blue-400 flex-shrink-0" />
                          <span className="text-slate-600 dark:text-slate-400">
                            Contact Name: <span className="text-slate-900 dark:text-white font-semibold">{task.userName||"Not provided"}</span>
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-xs sm:text-sm">
                          <Mail size={14} className="text-rose-500 dark:text-rose-400 flex-shrink-0" />
                          <span className="text-slate-600 dark:text-slate-400">
                            Email: <span className="text-slate-900 dark:text-white font-semibold">{task.userEmail||"Not provided"}</span>
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-xs sm:text-sm">
                          <Phone size={14} className="text-emerald-500 dark:text-emerald-400 flex-shrink-0" />
                          <span className="text-slate-600 dark:text-slate-400">
                            Phone: <span className="text-slate-900 dark:text-white font-semibold">{task.userPhone||"Not provided"}</span>
                          </span>
                        </div>
                        <div className="h-px bg-slate-100 dark:bg-white/[0.04] my-1" />
                        <div className="flex items-center gap-2 text-xs sm:text-sm">
                          <User size={14} className="text-blue-500 dark:text-blue-400 flex-shrink-0" />
                          <span className="text-slate-600 dark:text-slate-400">
                            Requested by: <span className="text-slate-900 dark:text-white font-semibold">{task.requestedBy||"Anonymous"}</span>
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-xs sm:text-sm">
                          <Home size={14} className="text-violet-500 dark:text-violet-400 flex-shrink-0" />
                          <span className="text-slate-600 dark:text-slate-400">
                            Landlord: <span className="text-slate-900 dark:text-white font-semibold">{task.landlordContact||"Contact in post"}</span>
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-xs sm:text-sm">
                          <MessageSquare size={14} className="text-violet-500 dark:text-violet-400 flex-shrink-0" />
                          <span className="text-slate-600 dark:text-slate-400">
                            Request: <span className="text-slate-900 dark:text-white font-semibold">{task.userRequest||"Secure the room"}</span>
                          </span>
                        </div>

                        {task.isReopen && task.reopenNote && (
                          <>
                            <div className="h-px bg-red-200 dark:bg-red-500/10 my-1" />
                            <div className="flex items-start gap-2 text-xs sm:text-sm">
                              <AlertTriangle size={14} className="text-red-500 flex-shrink-0 mt-0.5" />
                              <span className="text-red-600 dark:text-red-400 font-semibold">{task.reopenNote}</span>
                            </div>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Status Actions */}
                    <div className="flex flex-row sm:flex-col gap-2">
                      {task.status !== "in_progress" && task.status !== "done" && task.processStatus !== "in-progress" && task.processStatus !== "completed" && (
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.92 }}
                          onClick={() => handleTaskStatus(task.id, "in_progress")}
                          className="px-4 py-2 bg-amber-50 dark:bg-amber-600/20 hover:bg-amber-100 dark:hover:bg-amber-600/30 text-amber-600 dark:text-amber-300 rounded-xl text-xs font-bold uppercase tracking-wider border border-amber-200 dark:border-amber-500/20 transition-all min-h-[44px] flex-1 sm:flex-none flex items-center justify-center"
                        >
                          Start
                        </motion.button>
                      )}
                      {task.status !== "done" && task.processStatus !== "completed" && (
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.92 }}
                          onClick={() => handleTaskStatus(task.id, "done")}
                          className="px-4 py-2 bg-emerald-50 dark:bg-emerald-600/20 hover:bg-emerald-100 dark:hover:bg-emerald-600/30 text-emerald-600 dark:text-emerald-300 rounded-xl text-xs font-bold uppercase tracking-wider border border-emerald-200 dark:border-emerald-500/20 transition-all min-h-[44px] flex-1 sm:flex-none flex items-center justify-center"
                        >
                          Done
                        </motion.button>
                      )}
                      {(task.status === "done" || task.processStatus === "completed") && (
                        <span className="px-4 py-2 text-emerald-600 dark:text-emerald-400 text-xs font-bold uppercase tracking-wider text-center min-h-[44px] flex items-center justify-center">
                          ✓ Completed
                        </span>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          )}
        </div>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════════
   RECRUITMENT TAB (Student Applications)
   ═══════════════════════════════════════════════ */
const RecruitmentTab = ({
  studentsLoading, studentsData, filteredStudents, studentsSearch, setStudentsSearch,
  exportStudentsAsCSV, downloadStudentDocuments, docLoading, selectedStudent, fetchStudents, isMobile
}) => {
  const COLS = [
    { key: "First Name",             label: "First Name" },
    { key: "Last Name",              label: "Last Name" },
    { key: "Email",                  label: "Email" },
    { key: "contact Number",         label: "Contact No." },
    { key: "Date of Birth",          label: "Date of Birth" },
    { key: "Address",                label: "Address" },
    { key: "Passport Number",        label: "Passport No." },
    { key: "Issued Date",            label: "Issued Date" },
    { key: "Expiry Date",            label: "Expiry Date" },
    { key: "Emergency Contact",      label: "Emergency Contact" },
    { key: "Emergency Contact Name", label: "Emerg. Name" },
  ];
  // Only show columns that actually exist in the data
  const activeCols = studentsData.length
    ? COLS.filter(c => studentsData.some(s => s[c.key] != null && s[c.key] !== ""))
    : COLS;

  return (
  <div>
    {/* Header */}
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
      <div>
        <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">Students</h2>
        <p className="text-xs sm:text-sm text-slate-500">All registered student profiles from Studentpersonaldata</p>
      </div>
      <div className="flex items-center gap-2 w-full sm:w-auto">
        <div className="relative flex-1 sm:w-64">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-600 dark:text-slate-400" />
          <Input placeholder="Search students..." value={studentsSearch} onChange={(e) => setStudentsSearch(e.target.value)}
            className="pl-10 w-full border-slate-900/10 dark:border-white/10 rounded-xl text-slate-900 dark:text-white placeholder:text-slate-500"
            style={{background:'var(--ad-glass-2)'}} />
        </div>
        <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.92 }}
          onClick={fetchStudents}
          className="p-2.5 border border-slate-900/10 dark:border-white/10 rounded-xl hover:bg-slate-900/5 dark:hover:bg-white/10 transition-all min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-600 dark:text-slate-300"
          style={{background:'var(--ad-glass-2)'}}>
          <RefreshCw size={16} />
        </motion.button>
      </div>
    </div>

    {/* Summary + Export */}
    <div className="flex flex-wrap items-center gap-3 mb-6">
      <span className="px-3 py-1.5 border border-slate-900/10 dark:border-white/10 rounded-xl text-sm font-bold text-cyan-700 dark:text-cyan-300 backdrop-blur-sm" style={{background:'var(--ad-glass)'}}>Total: {studentsData.length}</span>
      <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
        onClick={exportStudentsAsCSV}
        disabled={studentsLoading || studentsData.length === 0}
        className="ml-auto px-4 py-2 text-white rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 shadow-lg shadow-indigo-500/20 transition-all disabled:opacity-50 min-h-[40px]"
        style={{background:'linear-gradient(135deg,#4f46e5,#2563eb)'}}>
        <Download size={14} />
        Export CSV
      </motion.button>
    </div>

    {/* Table */}
    <div className="bg-white/70 dark:bg-white/[0.03] backdrop-blur-sm border border-slate-200 dark:border-white/[0.08] rounded-xl sm:rounded-2xl overflow-hidden shadow-sm dark:shadow-none">
      {studentsLoading ? (
        <div className="flex items-center justify-center py-16 sm:py-20">
          <Loader2 className="animate-spin text-blue-500" size={32} />
        </div>
      ) : !isMobile ? (
        <div className="overflow-auto">
          <table className="min-w-full table-auto border-collapse">
            <thead className="sticky top-0 z-20 backdrop-blur-sm" style={{background:'var(--ad-thead)'}}>
              <tr>
                {activeCols.map(c => (
                  <th key={c.key} className="px-4 py-3 text-left text-[10px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                    {c.label}
                  </th>
                ))}
                <th className="px-4 py-3 text-left text-[10px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Docs</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={activeCols.length + 1} className="px-6 py-12 text-center">
                    <div className="inline-flex flex-col items-center gap-2">
                      <GraduationCap size={40} className="text-slate-600 dark:text-slate-300 dark:text-slate-700" />
                      <div className="text-sm font-medium text-slate-500">No students found</div>
                    </div>
                  </td>
                </tr>
              ) : filteredStudents.map((student, idx) => (
                <tr key={(student.Email || "") + idx} className="border-t border-slate-100 dark:border-white/[0.04] hover:bg-slate-50/50 dark:hover:bg-white/[0.02] transition-colors">
                  {activeCols.map(c => (
                    <td key={c.key} className="px-4 py-3 align-top text-sm text-slate-600 dark:text-slate-300 break-words max-w-[200px]">
                      {c.key === "Expiry Date" ? (
                        <span className="px-2 py-0.5 bg-blue-500/10 text-blue-400 rounded-full text-[10px] font-bold border border-blue-500/20">
                          {student[c.key] || "—"}
                        </span>
                      ) : c.key === "Email" ? (
                        <span className="text-slate-600 dark:text-slate-300 text-xs">{student[c.key] || "—"}</span>
                      ) : c.key === "Passport Number" ? (
                        <span className="font-mono text-sm text-slate-800 dark:text-slate-200">{student[c.key] || "—"}</span>
                      ) : (
                        student[c.key] != null && student[c.key] !== "" ? String(student[c.key]) : "—"
                      )}
                    </td>
                  ))}
                  <td className="px-4 py-3 align-top">
                    <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.92 }}
                      onClick={() => downloadStudentDocuments(student)}
                      disabled={docLoading && selectedStudent?.Email === student.Email}
                      className="px-3 py-1.5 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-indigo-500/20 transition-all disabled:opacity-50 min-h-[36px]"
                      style={{background:'linear-gradient(135deg,#4f46e5,#2563eb)'}}>
                      <Download size={12} />
                      {docLoading && selectedStudent?.Email === student.Email ? "..." : "Docs"}
                    </motion.button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        /* Mobile card view */
        <div className="p-3 space-y-3">
          {filteredStudents.length === 0 ? (
            <div className="text-center py-12 text-slate-500 text-sm">No students found.</div>
          ) : filteredStudents.map((student, idx) => (
            <div key={(student.Email || "") + idx} className="rounded-xl p-4 border border-slate-900/10 dark:border-white/10" style={{background:'var(--ad-glass)'}}>
              <p className="font-bold text-slate-900 dark:text-white">{student["First Name"]} {student["Last Name"]}</p>
              <p className="text-xs text-slate-500 mb-3">{student.Email}</p>
              <div className="grid grid-cols-1 gap-1.5 mb-3">
                {activeCols.filter(c => !["First Name","Last Name","Email"].includes(c.key)).map(c => (
                  <div key={c.key} className="flex justify-between items-start text-xs">
                    <span className="text-slate-600 dark:text-slate-400 mr-2 font-medium">{c.label}</span>
                    <span className="text-right text-slate-600 dark:text-slate-300">{student[c.key] != null && student[c.key] !== "" ? String(student[c.key]) : "—"}</span>
                  </div>
                ))}
              </div>
              <button onClick={() => downloadStudentDocuments(student)}
                disabled={docLoading && selectedStudent?.Email === student.Email}
                className="w-full px-3 py-2 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 min-h-[40px] disabled:opacity-50"
                style={{background:'linear-gradient(135deg,#4f46e5,#2563eb)'}}>
                <Download size={12} />
                {docLoading && selectedStudent?.Email === student.Email ? "Downloading..." : "Download Docs"}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  </div>
  );
};

/* ═══════════════════════════════════════════════
   VISAS TAB (Visa Applications)
   ═══════════════════════════════════════════════ */
const VisasTab = ({
  visaData, visaLoading, visaCols, filteredVisa,
  searchTerm, setSearchTerm, exportVisasAsCSV, formatCell, fetchVisas, isMobile
}) => (
  <div>
    {/* Header */}
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
      <div>
        <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">Visa Applications</h2>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">Live list of applications submitted by users</p>
      </div>
      <div className="flex items-center gap-2 w-full sm:w-auto">
        <div className="relative flex-1 sm:w-64">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-600 dark:text-slate-400" />
          <Input placeholder="Search visas..." value={searchTerm} onChange={(e)=>setSearchTerm(e.target.value)}
            className="pl-10 w-full border-slate-900/10 dark:border-white/10 rounded-xl text-slate-900 dark:text-white placeholder:text-slate-500"
            style={{background:'var(--ad-glass-2)'}}/>
        </div>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.92 }}
          onClick={fetchVisas}
          className="p-2.5 border border-slate-900/10 dark:border-white/10 rounded-xl hover:bg-slate-900/5 dark:hover:bg-white/10 transition-all min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-600 dark:text-slate-300"
          style={{background:'var(--ad-glass-2)'}}
        >
          <RefreshCw size={16} />
        </motion.button>
      </div>
    </div>

    {/* Summary chips + Export */}
    <div className="flex flex-wrap items-center gap-3 mb-6">
      <span className="px-3 py-1.5 border border-slate-900/10 dark:border-white/10 rounded-xl text-sm font-bold text-blue-700 dark:text-blue-300 backdrop-blur-sm" style={{background:'var(--ad-glass)'}}>Total: {visaData.length}</span>
      <span className="px-3 py-1.5 border border-slate-900/10 dark:border-white/10 rounded-xl text-sm font-bold text-emerald-300 backdrop-blur-sm" style={{background:'var(--ad-glass)'}}>
        Countries: {Array.from(new Set(visaData.map(r => String(r["Country"] || r.country || "").trim()).filter(Boolean))).length || 0}
      </span>
      <motion.button
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        onClick={exportVisasAsCSV}
        disabled={visaLoading || visaData.length === 0}
        className="ml-auto px-4 py-2 text-white rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 shadow-lg shadow-indigo-500/20 transition-all disabled:opacity-50 min-h-[40px]"
        style={{background:'linear-gradient(135deg,#4f46e5,#2563eb)'}}
      >
        <Download size={14} />
        Export CSV
      </motion.button>
    </div>

    {/* Visa Table */}
    <div className="bg-white/70 dark:bg-white/[0.03] backdrop-blur-sm border border-slate-200 dark:border-white/[0.08] rounded-xl sm:rounded-2xl overflow-hidden shadow-sm dark:shadow-none">
      {visaLoading ? (
        <div className="flex items-center justify-center py-16 sm:py-20">
          <Loader2 className="animate-spin text-blue-500" size={32} />
        </div>
      ) : !isMobile ? (
        <div className="overflow-auto">
          <table className="min-w-full table-auto border-collapse">
            <thead className="sticky top-0 z-20 backdrop-blur-sm" style={{background:'var(--ad-thead)'}}>
              <tr>
                {visaCols.length === 0 ? (
                  <th className="px-4 py-3 text-left text-sm text-slate-600 dark:text-slate-400">No Columns</th>
                ) : visaCols.map(col => (
                  <th key={col} className="px-4 py-3 text-left text-[10px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visaData.length === 0 ? (
                <tr>
                  <td colSpan={visaCols.length || 1} className="px-6 py-12 text-center">
                    <div className="inline-flex flex-col items-center gap-2">
                      <Globe size={40} className="text-slate-600 dark:text-slate-300 dark:text-slate-700" />
                      <div className="text-sm font-medium text-slate-500">No visa applications yet</div>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredVisa.map((row, i) => (
                  <tr key={i} className="border-t border-slate-100 dark:border-white/[0.04] hover:bg-slate-50/50 dark:hover:bg-white/[0.02] transition-colors">
                    {visaCols.map(col => (
                      <td key={col} className="px-4 py-3 align-top text-sm text-slate-600 dark:text-slate-300 break-words max-w-[220px]">
                        {formatCell(row[col])}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        /* Mobile card view */
        <div className="p-3 space-y-3">
          {visaData.length === 0 ? (
            <div className="text-center py-12">
              <Globe size={40} className="mx-auto text-slate-600 dark:text-slate-300 dark:text-slate-700 mb-3" />
              <p className="text-sm text-slate-500">No visa applications yet</p>
            </div>
          ) : filteredVisa.map((row, idx) => {
            const colsToShow = visaCols.slice(0, 6);
            return (
              <div key={idx} className="bg-white dark:bg-white/5 p-4 rounded-xl border border-slate-100 dark:border-white/[0.06] shadow-sm">
                <div className="flex justify-between items-start mb-2">
                  <div className="flex-1 min-w-0">
                    <div className="text-[10px] text-slate-600 dark:text-slate-400 font-bold">#{idx + 1}</div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {formatCell(row["Full Name"] || row["name"] || row["ApplicantName"] || row["Email"] || "Applicant")}
                    </div>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-full font-bold border border-blue-200 dark:border-blue-500/20 ml-2">
                    {formatCell(row["Country"] || row["country"] || "")}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {colsToShow.map(col => (
                    <div key={col} className="flex justify-between items-start text-xs">
                      <span className="text-slate-600 dark:text-slate-400 mr-2 truncate font-medium">{col}</span>
                      <span className="text-right text-slate-700 dark:text-slate-300 break-words">{formatCell(row[col])}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  </div>
);


/* ═══════════════════════════════════════════════
   DS-160 TAB (website applications: filled / not filled, Fill now via the extension)
   ═══════════════════════════════════════════════ */
const DS160_COLS = "s_no,application_id,status,surname,given_name,passport_number,email,location,current_section,updated_at,completed_at,interview:answers->>INTERVIEW_LOCATION";
const CEAC_URL = "https://ceac.state.gov/GenNIV/Default.aspx";
const tc = (v) => String(v || "").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
const fmtIST = (t) => (t ? new Date(t).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }) : "-");
const placeOf = (r) => tc(String(r.interview || r.location || "").replace(/^INDIA,\s*/i, "")) || "-";

const Ds160Tab = ({ refreshKey }) => {
  const [rows, setRows] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [view, setView] = useState("todo");
  const [q, setQ] = useState("");
  const [ext, setExt] = useState(undefined); // undefined = checking, null = not found, { version }
  const [busy, setBusy] = useState(null);
  const [notice, setNotice] = useState(null); // { kind: ok | warn | err, text }
  const [copied, setCopied] = useState(null);

  const load = async () => {
    try {
      const { data, error } = await supabase.from("ds160_applications").select(DS160_COLS).order("s_no", { ascending: false });
      if (error) throw error;
      setRows(data || []); setLoadError("");
    } catch (e) {
      setRows([]);
      setLoadError(/does not exist|relation|schema cache/i.test(String(e?.message)) ? "The DS-160 table isn't set up in Supabase yet." : "Couldn't load DS-160 applications: " + (e?.message || e));
    }
  };
  useEffect(() => { load(); }, [refreshKey]);
  // Coming back from the DS-160 tab: pick up the newly saved DS-160 number.
  useEffect(() => {
    const onVis = () => { if (document.visibilityState === "visible") load(); };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);
  useEffect(() => {
    let live = true;
    const check = async () => { const r = await detectExtension(); if (live) setExt(r); };
    check();
    const onMsg = (e) => { if (e.source === window && e.data?.source === "slotpilot-ds160-ext" && e.data.type === "ready") setExt({ version: e.data.version }); };
    window.addEventListener("message", onMsg);
    return () => { live = false; window.removeEventListener("message", onMsg); };
  }, []);

  const all = rows || [];
  const filled = all.filter((r) => validDs(r.application_id));
  const todo = all.filter((r) => !validDs(r.application_id))
    .sort((a, b) => (a.status === "completed" ? 0 : 1) - (b.status === "completed" ? 0 : 1) || b.s_no - a.s_no);
  const needle = q.trim().toLowerCase();
  const match = (r) => !needle || [r.s_no, r.given_name, r.surname, r.passport_number, r.email, r.application_id, placeOf(r)].some((v) => String(v ?? "").toLowerCase().includes(needle));
  const list = (view === "todo" ? todo : filled).filter(match);

  const fill = async (r) => {
    const name = tc([r.given_name, r.surname].filter(Boolean).join(" ")) || `S.No ${r.s_no}`;
    if (!ext) { setNotice({ kind: "err", text: "The DS-160 Autofill extension (version 3.11 or newer) isn't installed or enabled in this browser. Install it, sign in to the SlotPilot website inside it, then reload this page." }); return; }
    let force = false;
    if (r.status !== "completed") {
      if (!window.confirm(`${name} (S.No ${r.s_no}) hasn't finished the form on the website yet.\n\nStart the official DS-160 anyway? Unanswered questions will be left for you to fill.`)) return;
      force = true;
    }
    setBusy(r.s_no); setNotice(null);
    const res = await fillWithExtension(r.s_no, force);
    setBusy(null);
    if (res.ok && res.code === "started") {
      setNotice({ kind: "ok", text: `Opened a new DS-160 for ${name} (${tc(res.location)}) in a new tab. Type the CAPTCHA there and Autopilot fills the form. Its DS-160 number is saved automatically and it moves to "Filled" when you come back here.` });
    } else if (res.ok && res.code === "has_ds") {
      setNotice({ kind: "warn", text: res.message + " It's now listed under Filled." }); load();
    } else {
      setNotice({ kind: res.ok && res.code === "signin" ? "warn" : "err", text: res.message || "Something went wrong." });
    }
  };
  const copy = async (ds) => { try { await navigator.clipboard.writeText(ds); setCopied(ds); setTimeout(() => setCopied(null), 1500); } catch { /* ignore */ } };

  const noticeCls = { ok: "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200", warn: "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200", err: "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300" };
  const seg = (id, label, n) => (
    <button type="button" onClick={() => setView(id)} aria-pressed={view === id}
      className={`flex-1 sm:flex-none px-4 sm:px-6 py-2 rounded-xl text-xs sm:text-sm font-bold min-h-[40px] transition-all ${view === id ? "text-white shadow-lg shadow-indigo-500/25" : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"}`}
      style={view === id ? { background: "linear-gradient(135deg,#4f46e5 0%,#2563eb 55%,#0891b2 100%)" } : undefined}>
      {label} <span className={`ml-1 px-1.5 py-0.5 rounded-md text-[11px] ${view === id ? "bg-white/20" : "bg-slate-900/[0.06] dark:bg-white/10"}`}>{n}</span>
    </button>
  );

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">DS-160 applications</h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">Filled = has a valid DS-160 number (like AA00ABC123). Everything else is not filled yet.</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600 dark:text-slate-400" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, S.No, passport…" aria-label="Search DS-160 applications"
            className="pl-10 w-full border-slate-900/10 dark:border-white/10 rounded-xl text-slate-900 dark:text-white placeholder:text-slate-500" style={{ background: "var(--ad-glass)" }} />
        </div>
      </div>

      <div data-ext-status className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-xs sm:text-sm ${ext ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200" : ext === null ? "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200" : "border-slate-900/10 dark:border-white/10 text-slate-600 dark:text-slate-400"}`}>
        <span className={`mt-1 h-2 w-2 flex-none rounded-full ${ext ? "bg-emerald-500" : ext === null ? "bg-amber-500" : "bg-slate-400"}`} aria-hidden="true" />
        <span>{ext ? <>DS-160 Autofill extension connected (version {ext.version}). <b>Fill now</b> opens the official DS-160 in a new tab; you type the CAPTCHA, the extension fills the rest. It never signs or submits.</>
          : ext === null ? <>DS-160 Autofill extension not found in this browser. To use <b>Fill now</b>, install version 3.11 or newer in Chrome, sign in to the SlotPilot website inside it, then reload this page.</>
          : "Looking for the DS-160 Autofill extension…"}</span>
      </div>

      {notice && (
        <div role="status" data-notice={notice.kind} className={`flex items-start justify-between gap-3 rounded-2xl border px-4 py-3 text-sm ${noticeCls[notice.kind]}`}>
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss" className="flex-none opacity-70 hover:opacity-100">✕</button>
        </div>
      )}
      {loadError && <div className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">{loadError}</div>}

      <div className="flex gap-1 p-1 rounded-2xl border border-slate-900/10 dark:border-white/10 w-full sm:w-fit" style={{ background: "var(--ad-glass)" }} role="group" aria-label="Show">
        {seg("todo", "Not filled", todo.length)}
        {seg("done", "Filled", filled.length)}
      </div>

      {rows === null ? (
        <div className="flex justify-center py-16 text-slate-600 dark:text-slate-400"><Loader2 className="animate-spin" size={28} /></div>
      ) : list.length === 0 ? (
        <div className="rounded-2xl border border-slate-900/10 dark:border-white/10 px-4 py-10 text-center text-sm text-slate-600 dark:text-slate-400" style={{ background: "var(--ad-glass)" }}>
          {needle ? "No applications match your search." : view === "todo" ? "Nothing waiting: every application has a DS-160 number." : "No filled DS-160s yet."}
        </div>
      ) : (
        <ul className="space-y-2.5" data-list={view}>
          {list.map((r) => {
            const name = tc([r.given_name, r.surname].filter(Boolean).join(" ")) || "Name not entered yet";
            const ds = validDs(r.application_id);
            const odd = !ds && String(r.application_id ?? "").trim();
            const done = r.status === "completed";
            return (
              <li key={r.s_no} data-sno={r.s_no} className="ad-glass-card rounded-2xl border border-slate-900/10 dark:border-white/10 p-3.5 sm:p-4 backdrop-blur-sm" style={{ background: "var(--ad-glass)" }}>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <span className="flex-none rounded-lg bg-slate-900/[0.06] dark:bg-white/10 px-2 py-1 text-[11px] font-black text-slate-700 dark:text-slate-200 tabular-nums">#{r.s_no}</span>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 dark:text-white truncate">{name}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 break-words">
                        {[r.passport_number && `Passport ${r.passport_number}`, placeOf(r) !== "-" && placeOf(r), r.email].filter(Boolean).join(" · ") || "No details yet"}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider ${done ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-amber-500/15 text-amber-700 dark:text-amber-300"}`}>
                          {done ? "Form completed" : "Form in progress"}
                        </span>
                        <span className="text-[11px] text-slate-600 dark:text-slate-400">Updated {fmtIST(r.updated_at)}</span>
                        {odd && <span className="text-[11px] text-amber-700 dark:text-amber-300">Saved value “{odd}” isn't a DS-160 number</span>}
                      </div>
                    </div>
                  </div>
                  {ds ? (
                    <div className="flex items-center gap-2 sm:flex-none">
                      <code className="rounded-lg bg-slate-900/[0.06] dark:bg-white/10 px-2.5 py-1.5 text-sm font-bold tracking-wide text-slate-900 dark:text-white">{ds}</code>
                      <button type="button" onClick={() => copy(ds)} aria-label={`Copy ${ds}`} title="Copy"
                        className="h-9 w-9 flex items-center justify-center rounded-lg border border-slate-900/10 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/10">
                        {copied === ds ? <Check size={15} /> : <Copy size={15} />}
                      </button>
                      <a href={CEAC_URL} target="_blank" rel="noopener noreferrer" title="Open the DS-160 site to retrieve this application"
                        className="h-9 px-3 flex items-center gap-1.5 rounded-lg border border-slate-900/10 dark:border-white/10 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-900/5 dark:hover:bg-white/10">
                        <ExternalLink size={14} />DS-160 site
                      </a>
                    </div>
                  ) : (
                    <button type="button" onClick={() => fill(r)} disabled={busy !== null}
                      className="sm:flex-none w-full sm:w-auto px-4 py-2.5 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/20 transition-all disabled:opacity-60 min-h-[42px]"
                      style={{ background: "linear-gradient(135deg,#4f46e5 0%,#2563eb 100%)" }}>
                      {busy === r.s_no ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />}
                      {busy === r.s_no ? "Opening…" : "Fill now"}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default AdminDashboard;

/* ═══════════════════════════════════════════════
   ENQUIRIES TAB (Personalised Guidance)
   ═══════════════════════════════════════════════ */
const EnquiriesTab = ({
  enquiriesData, enquiriesLoading, filteredEnquiries, enquiryCols,
  enquiriesSearch, setEnquiriesSearch, exportEnquiriesAsCSV, formatCell, fetchEnquiries, isMobile
}) => (
  <div>
    {/* Header */}
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
      <div>
        <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">Enquiries</h2>
        <p className="text-xs sm:text-sm text-slate-500">All personalised guidance submissions</p>
      </div>
      <div className="flex items-center gap-2 w-full sm:w-auto">
        <div className="relative flex-1 sm:w-64">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-600 dark:text-slate-400" />
          <Input placeholder="Search enquiries..." value={enquiriesSearch} onChange={(e) => setEnquiriesSearch(e.target.value)}
            className="pl-10 w-full border-slate-900/10 dark:border-white/10 rounded-xl text-slate-900 dark:text-white placeholder:text-slate-500"
            style={{background:'var(--ad-glass-2)'}} />
        </div>
        <motion.button
          whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.92 }}
          onClick={fetchEnquiries}
          className="p-2.5 border border-slate-900/10 dark:border-white/10 rounded-xl hover:bg-slate-900/5 dark:hover:bg-white/10 transition-all min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-600 dark:text-slate-300"
          style={{background:'var(--ad-glass-2)'}}
        >
          <RefreshCw size={16} />
        </motion.button>
      </div>
    </div>

    {/* Summary chips + Export */}
    <div className="flex flex-wrap items-center gap-3 mb-6">
      <span className="px-3 py-1.5 border border-slate-900/10 dark:border-white/10 rounded-xl text-sm font-bold text-amber-700 dark:text-amber-300 backdrop-blur-sm" style={{background:'var(--ad-glass)'}}>Total: {enquiriesData.length}</span>
      <motion.button
        whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
        onClick={exportEnquiriesAsCSV}
        disabled={enquiriesLoading || enquiriesData.length === 0}
        className="ml-auto px-4 py-2 text-white rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 shadow-lg shadow-indigo-500/20 transition-all disabled:opacity-50 min-h-[40px]"
        style={{background:'linear-gradient(135deg,#4f46e5,#2563eb)'}}
      >
        <Download size={14} />
        Export CSV
      </motion.button>
    </div>

    {/* Table */}
    <div className="bg-white/70 dark:bg-white/[0.03] backdrop-blur-sm border border-slate-200 dark:border-white/[0.08] rounded-xl sm:rounded-2xl overflow-hidden shadow-sm dark:shadow-none">
      {enquiriesLoading ? (
        <div className="flex items-center justify-center py-16 sm:py-20">
          <Loader2 className="animate-spin text-blue-500" size={32} />
        </div>
      ) : !isMobile ? (
        <div className="overflow-auto">
          <table className="min-w-full table-auto border-collapse">
            <thead className="sticky top-0 z-20 backdrop-blur-sm" style={{background:'var(--ad-thead)'}}>
              <tr>
                {enquiryCols.length === 0 ? (
                  <th className="px-4 py-3 text-left text-sm text-slate-600 dark:text-slate-400">No Columns</th>
                ) : enquiryCols.map(col => (
                  <th key={col} className="px-4 py-3 text-left text-[10px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {enquiriesData.length === 0 ? (
                <tr>
                  <td colSpan={enquiryCols.length || 1} className="px-6 py-12 text-center">
                    <div className="inline-flex flex-col items-center gap-2">
                      <Mail size={40} className="text-slate-600 dark:text-slate-300 dark:text-slate-700" />
                      <div className="text-sm font-medium text-slate-500">No enquiries yet</div>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredEnquiries.map((row, i) => (
                  <tr key={i} className="border-t border-slate-100 dark:border-white/[0.04] hover:bg-slate-50/50 dark:hover:bg-white/[0.02] transition-colors">
                    {enquiryCols.map(col => (
                      <td key={col} className="px-4 py-3 align-top text-sm text-slate-600 dark:text-slate-300 break-words max-w-[220px]">
                        {formatCell(row[col])}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        /* Mobile card view */
        <div className="p-3 space-y-3">
          {enquiriesData.length === 0 ? (
            <div className="text-center py-12">
              <Mail size={40} className="mx-auto text-slate-600 dark:text-slate-300 dark:text-slate-700 mb-3" />
              <p className="text-sm text-slate-500">No enquiries yet</p>
            </div>
          ) : filteredEnquiries.map((row, idx) => (
            <div key={idx} className="bg-white dark:bg-white/5 p-4 rounded-xl border border-slate-100 dark:border-white/[0.06] shadow-sm">
              <div className="flex justify-between items-start mb-2">
                <div className="flex-1 min-w-0">
                  <div className="text-[10px] text-slate-600 dark:text-slate-400 font-bold">#{idx + 1}</div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {formatCell(row["Student Name"] || row["Email Id"] || "Enquiry")}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {enquiryCols.slice(0, 6).map(col => (
                  <div key={col} className="flex justify-between items-start text-xs">
                    <span className="text-slate-600 dark:text-slate-400 mr-2 truncate font-medium">{col}</span>
                    <span className="text-right text-slate-700 dark:text-slate-300 break-words">{formatCell(row[col])}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  </div>
);
