import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: "🏠" },
  { to: "/datasets", label: "Datasets", icon: "📊" },
  { to: "/documents", label: "Documents", icon: "📄" },
  { to: "/chat", label: "AI Chat", icon: "💬" },
  { to: "/analytics", label: "Analytics", icon: "📈" },
  { to: "/reports", label: "Reports", icon: "🧾" },
];

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex bg-slate-50">
      <aside className="w-64 bg-brand-900 text-white flex flex-col shrink-0">
        <div className="p-5 border-b border-white/10">
          <h1 className="text-xl font-bold tracking-tight">InsightAI</h1>
          <p className="text-xs text-brand-100/70">AI Data Analyst Platform</p>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive ? "bg-brand-500 text-white" : "text-brand-100/80 hover:bg-white/10"
                }`
              }
            >
              <span>{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="p-4 border-t border-white/10">
          <p className="text-sm font-medium truncate">{user?.full_name}</p>
          <p className="text-xs text-brand-100/60 truncate">{user?.email}</p>
          <button
            onClick={() => {
              logout();
              navigate("/login");
            }}
            className="mt-3 text-xs text-brand-100/80 hover:text-white underline"
          >
            Sign out
          </button>
        </div>
      </aside>
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-6xl mx-auto p-8">{children}</div>
      </main>
    </div>
  );
}
