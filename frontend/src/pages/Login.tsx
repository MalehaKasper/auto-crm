import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLogin } from "../api/auth";

export function Login() {
  const navigate = useNavigate();
  const login = useLogin();
  const [form, setForm] = useState({ login: "", password: "", key: "" });
  const [step, setStep] = useState<"credentials" | "key">("credentials");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    try {
      const payload: { login: string; password: string; key?: string } = {
        login: form.login,
        password: form.password,
      };
      if (step === "key") payload.key = form.key;

      const result = await login.mutateAsync(payload);
      if (result.password_change_required) {
        navigate("/change-password");
      } else {
        navigate("/");
      }
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })
        ?.response?.data?.detail;
      if (detail === "sysadmin_key_required") {
        setStep("key");
      } else {
        setError("Невірний логін або пароль");
        setStep("credentials");
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100">
      <div className="bg-white rounded-xl shadow p-8 w-full max-w-sm">
        <h1 className="text-2xl font-bold text-slate-900 mb-6">CRM Вхід</h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          {step === "credentials" ? (
            <>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Логін</label>
                <input
                  type="text"
                  value={form.login}
                  onChange={(e) => setForm((p) => ({ ...p, login: e.target.value }))}
                  required
                  autoComplete="username"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Пароль</label>
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                  required
                  autoComplete="current-password"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>
            </>
          ) : (
            <div>
              <p className="text-sm text-slate-500 mb-3">
                Введіть ключ доступу для акаунта <span className="font-medium text-slate-700">{form.login}</span>
              </p>
              <label className="block text-sm font-medium text-slate-700 mb-1">Ключ доступу</label>
              <input
                type="password"
                value={form.key}
                onChange={(e) => setForm((p) => ({ ...p, key: e.target.value }))}
                required
                autoFocus
                autoComplete="off"
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
              />
              <button
                type="button"
                onClick={() => { setStep("credentials"); setError(""); }}
                className="mt-2 text-xs text-slate-400 hover:text-slate-600"
              >
                ← Назад
              </button>
            </div>
          )}

          {error && <p className="text-red-600 text-sm">{error}</p>}

          <button
            type="submit"
            disabled={login.isPending}
            className="w-full bg-blue-700 text-white py-2.5 rounded-lg font-medium hover:bg-blue-800 disabled:opacity-50"
          >
            {login.isPending ? "Вхід..." : "Увійти"}
          </button>
        </form>
      </div>
    </div>
  );
}
