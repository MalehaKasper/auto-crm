import { Link, useNavigate } from "react-router-dom";
import { useLogout, useMe } from "../api/auth";
import { Breadcrumb } from "./Breadcrumb";
import type { ReactNode } from "react";

export function Layout({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const logout = useLogout();
  const { data: me } = useMe();

  const handleLogout = async () => {
    await logout.mutateAsync();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="h-14 bg-white border-b border-slate-200 sticky top-0 z-40 flex items-center px-6 gap-4">
        <Link to="/" className="font-bold text-blue-700 text-base shrink-0 hover:text-blue-800 transition-colors">
          Auto CRM
        </Link>
        <div className="w-px h-5 bg-slate-200 shrink-0" />
        <div className="flex-1 min-w-0">
          <Breadcrumb />
        </div>
        <div className="flex items-center gap-4 shrink-0">
          {me && (
            <span className="text-sm text-slate-600">
              {me.name}
              {me.role_name && <span className="text-slate-400"> · {me.role_name}</span>}
            </span>
          )}
          <button
            onClick={handleLogout}
            className="text-sm text-slate-500 hover:text-slate-900 transition-colors"
          >
            Вийти
          </button>
        </div>
      </header>
      <main className="p-6">{children}</main>
    </div>
  );
}
