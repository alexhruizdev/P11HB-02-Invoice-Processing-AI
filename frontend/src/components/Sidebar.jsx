import { Link, useLocation } from "react-router-dom";
import { LayoutDashboard, TrendingUp, Building2 } from "lucide-react";

function Sidebar() {
  const location = useLocation();
  const isActive = (path) => location.pathname === path;

  return (
    <aside className="w-64 h-screen fixed left-0 top-0 bg-[var(--bg-panel)] border-r border-[var(--border)] flex flex-col">
      <div className="px-6 py-6 border-b border-[var(--border)]">
        <h1 className="text-lg font-semibold text-[var(--text-h)]">
          Ledger AP
        </h1>
        <p className="text-xs text-[var(--text)] mt-1 font-mono tracking-wide">
          P11HB-02 · Invoice AI
        </p>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        <Link
          to="/"
          className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm border-l-2 transition-colors ${
            isActive("/")
              ? "bg-[var(--accent-bg)] text-[var(--accent)] border-[var(--accent)] font-medium"
              : "text-[var(--text)] border-transparent hover:bg-[var(--bg-panel-2)] hover:text-[var(--text-h)]"
          }`}
        >
          <LayoutDashboard size={18} />
          Dashboard
        </Link>
        <Link
          to="/cashflow"
          className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm border-l-2 transition-colors ${
            isActive("/cashflow")
              ? "bg-[var(--accent-bg)] text-[var(--accent)] border-[var(--accent)] font-medium"
              : "text-[var(--text)] border-transparent hover:bg-[var(--bg-panel-2)] hover:text-[var(--text-h)]"
          }`}
        >
          <TrendingUp size={18} />
          Flujo de Caja
        </Link>
        <div className="flex items-center gap-3 px-3 py-2 rounded-md text-sm text-[var(--text)] opacity-40 cursor-not-allowed border-l-2 border-transparent">
          <Building2 size={18} />
          Proveedores
        </div>
      </nav>

      <div className="px-6 py-4 border-t border-[var(--border)] text-[11px] font-mono text-[var(--text)] tracking-wide">
        ACCOUNTS PAYABLE AUTOMATION
      </div>
    </aside>
  );
}

export default Sidebar;
