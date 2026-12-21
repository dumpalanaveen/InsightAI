import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

import AuthPage from "../components/AuthPage";
export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await register(fullName.trim(), email.trim(), password);
      navigate(state?.from || "/dashboard", {
        replace: true,
        state: { question: state?.question },
      });
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "We couldn’t create your account. Check your connection and try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthPage register>
      {error && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-7 space-y-4">
        <div>
          <label
            htmlFor="register-name"
            className="text-sm font-bold text-slate-800"
          >
            Full name
          </label>
          <input
            id="register-name"
            autoComplete="name"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="input-field mt-2"
            placeholder="Jane Doe"
          />
        </div>
        <div>
          <label
            htmlFor="register-email"
            className="text-sm font-bold text-slate-800"
          >
            Email address
          </label>
          <input
            id="register-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input-field mt-2"
            placeholder="you@company.com"
          />
        </div>
        <div>
          <label
            htmlFor="register-password"
            className="text-sm font-bold text-slate-800"
          >
            Password
          </label>
          <input
            id="register-password"
            type="password"
            autoComplete="new-password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input-field mt-2"
            placeholder="At least 6 characters"
          />
          <p className="mt-1.5 text-xs text-slate-400">
            Use at least 6 characters.
          </p>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="btn-primary w-full !py-3.5"
        >
          {loading ? "Creating your account…" : "Create your account"}
          <span aria-hidden="true">→</span>
        </button>
      </form>

      <p className="mt-7 border-t border-slate-200 pt-6 text-center text-sm text-slate-500">
        Already have an account?{" "}
        <Link
          state={state}
          to="/login"
          className="font-bold text-brand-700 hover:text-brand-500"
        >
          Sign in
        </Link>
      </p>
    </AuthPage>
  );
}
