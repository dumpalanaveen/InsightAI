import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

import AuthPage from "../components/AuthPage";
export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email.trim(), password);
      navigate(state?.from || "/dashboard", {
        replace: true,
        state: { question: state?.question },
      });
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "We couldn’t sign you in. Check your connection and try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthPage>
      {error && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-7 space-y-5">
        <div>
          <label
            htmlFor="login-email"
            className="text-sm font-bold text-slate-800"
          >
            Email address
          </label>
          <input
            id="login-email"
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
            htmlFor="login-password"
            className="text-sm font-bold text-slate-800"
          >
            Password
          </label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input-field mt-2"
            placeholder="Enter your password"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="btn-primary w-full !py-3.5"
        >
          {loading ? "Signing in…" : "Sign in to InsightAI"}
          <span aria-hidden="true">→</span>
        </button>
      </form>

      <p className="mt-7 border-t border-slate-200 pt-6 text-center text-sm text-slate-500">
        New to InsightAI?{" "}
        <Link
          state={state}
          to="/register"
          className="font-bold text-brand-700 hover:text-brand-500"
        >
          Create an account
        </Link>
      </p>
    </AuthPage>
  );
}
