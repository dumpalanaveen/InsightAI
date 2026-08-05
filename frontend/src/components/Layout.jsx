import { NavLink, useNavigate } from "react-router-dom";
import {
  BarChart3, Bell, Bot, FileBarChart, FileText, LayoutDashboard,
  LogOut, Menu, Moon, Search, Settings, Sun, Upload, X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";

const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/chat", label: "AI Chat", icon: Bot },
  { to: "/datasets", label: "Datasets", icon: FileBarChart },
  { to: "/documents", label: "Documents", icon: FileText },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/reports", label: "Reports", icon: Upload },
];

export default function Layout({ children, variant = "light", actions }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [theme, setTheme] = useState(() => localStorage.getItem("insightai_theme") || variant);
  const isDark = theme === "dark";
  useEffect(() => { localStorage.setItem("insightai_theme", theme); }, [theme]);
  const toggleTheme = () => setTheme((current) => current === "dark" ? "light" : "dark");
  const pageMatches = navItems.filter((item) => item.label.toLowerCase().includes(searchQuery.trim().toLowerCase()));
  const goToPage = (page) => { if (page) { navigate(page.to); setSearchQuery(""); } };

  return (
    <div className={`min-h-screen ${isDark ? "dark-surface theme-dark" : "app-surface theme-light"}`}>
      <button className="neo-button fixed left-4 top-4 z-50 inline-flex h-10 w-10 items-center justify-center md:hidden" onClick={() => setMenuOpen(true)} aria-label="Open navigation">
        <Menu size={20} />
      </button>
      {menuOpen && <button className="fixed inset-0 z-40 bg-slate-950/40 md:hidden" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <aside className={`sidebar fixed inset-y-0 left-0 z-50 flex w-[244px] flex-col px-3 py-5 transition-transform md:translate-x-0 ${menuOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="mb-6 flex items-start justify-between px-2">
          <div>
            <div className="flex items-center gap-2 text-lg font-bold tracking-tight"><span className="brand-mark grid h-9 w-9 place-items-center rounded-xl"><Bot size={18} /></span>InsightAI</div>
            <p className="mt-1 text-[11px] text-slate-400">Your intelligent data studio</p>
          </div>
          <button className="mt-0.5 text-indigo-100 md:hidden" onClick={() => setMenuOpen(false)} aria-label="Close navigation"><X size={19} /></button>
        </div>
        <nav className="space-y-1">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} onClick={() => setMenuOpen(false)} className={({ isActive }) => `nav-item flex items-center gap-3 px-3 py-2.5 text-sm font-medium transition ${isActive ? "nav-active" : ""}`}>
              <Icon size={17} strokeWidth={1.8} />{label}
            </NavLink>
          ))}
          <NavLink to="/settings" onClick={() => setMenuOpen(false)} className={({ isActive }) => `nav-item flex items-center gap-3 px-3 py-2.5 text-sm font-medium transition ${isActive ? "nav-active" : ""}`}><Settings size={17} />Settings</NavLink>
        </nav>
        <div className="sidebar-user mt-auto px-2 pt-4">
          <div className="flex items-center gap-2.5">
            <div className="avatar grid h-9 w-9 place-items-center rounded-full text-xs font-bold">{user?.full_name?.slice(0, 1)?.toUpperCase() || "U"}</div>
            <div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">{user?.full_name || "User"}</p><p className="truncate text-[10px] text-slate-400">{user?.email}</p></div>
            <button className="text-slate-400 hover:text-violet-500" onClick={() => { logout(); navigate("/login"); }} aria-label="Sign out"><LogOut size={16} /></button>
          </div>
        </div>
      </aside>
      <main className="app-main min-h-screen md:ml-[244px]">
        <header className="flex h-[76px] items-center justify-between px-6 md:px-8">
          <div className="relative ml-12 w-full max-w-sm md:ml-0"><Search className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-slate-400" size={16} /><form onSubmit={(event) => { event.preventDefault(); goToPage(pageMatches[0]); }}><input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} className="input-field search-input py-2 text-xs" placeholder="Search pages..." aria-label="Search pages" /></form>{searchQuery.trim() && <div className="search-results absolute left-0 right-0 top-[calc(100%+8px)] z-30 overflow-hidden rounded-xl p-1">{pageMatches.length ? pageMatches.map(({ to, label, icon: Icon }) => <button key={to} onMouseDown={() => goToPage({ to })} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium"><Icon size={15}/>{label}</button>) : <p className="px-3 py-2 text-xs text-slate-400">No page found</p>}</div>}</div>
          <div className="ml-4 flex items-center gap-2"><button className="btn-icon" onClick={toggleTheme} aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}>{isDark ? <Sun size={18} /> : <Moon size={18} />}</button><button className="btn-icon relative" aria-label="Notifications"><Bell size={18} /><span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-rose-500" /></button><div className="avatar grid h-9 w-9 place-items-center rounded-full text-xs font-bold">{user?.full_name?.slice(0, 1)?.toUpperCase() || "U"}</div></div>
        </header>
        <div className={`px-4 py-6 md:px-8 ${isDark ? "md:py-5" : "md:pb-8"}`}>{actions}{children}</div>
      </main>
    </div>
  );
}
