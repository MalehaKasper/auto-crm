import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useChangePassword } from "../api/auth";

export function ChangePassword() {
  const navigate = useNavigate();
  const changePw = useChangePassword();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await changePw.mutateAsync({ current_password: current, new_password: next });
      navigate("/work-orders");
    } catch {
      setError("Помилка. Перевірте поточний пароль.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100">
      <div className="bg-white rounded-xl shadow p-8 w-full max-w-sm">
        <h1 className="text-xl font-bold text-slate-900 mb-2">Зміна пароля</h1>
        <p className="text-slate-500 text-sm mb-6">Адміністратор вимагає змінити пароль перед початком роботи.</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Поточний пароль</label>
            <input type="password" value={current} onChange={(e) => setCurrent(e.target.value)} required
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Новий пароль</label>
            <input type="password" value={next} onChange={(e) => setNext(e.target.value)} required minLength={8}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
          </div>
          {error && <p className="text-red-600 text-sm">{error}</p>}
          <button type="submit" disabled={changePw.isPending}
            className="w-full bg-blue-700 text-white py-2.5 rounded-lg font-medium hover:bg-blue-800 disabled:opacity-50">
            {changePw.isPending ? "Збереження..." : "Зберегти пароль"}
          </button>
        </form>
      </div>
    </div>
  );
}
