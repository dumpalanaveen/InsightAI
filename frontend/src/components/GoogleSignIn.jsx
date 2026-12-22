import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { authAPI } from "../api/client";
import { useAuth } from "../context/AuthContext";

let sdk;
function loadGoogle() {
  if (!sdk) {
    sdk = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.onload = () => resolve(window.google.accounts.id);
      script.onerror = () => {
        sdk = undefined;
        reject(new Error("Google script unavailable"));
      };
      document.head.appendChild(script);
    });
  }
  return sdk;
}

export default function GoogleSignIn() {
  const button = useRef(null);
  const { googleLogin } = useAuth();
  const { state } = useLocation();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [link, setLink] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [unavailable, setUnavailable] = useState(false);

  const signIn = useCallback(async (credential, password) => {
      setBusy(true);
      setError("");
      try {
        await googleLogin(credential, password);
        navigate(state?.from || "/dashboard", {
          replace: true, state: { question: state?.question },
        });
      } catch (err) {
        const detail = err.response?.data?.detail;
        if (detail?.code === "password_required") {
          setLink({ credential, email: detail.email });
          return;
        }
        setError(typeof detail === "string" ? detail : "Google sign-in failed. Try again.");
      } finally {
        setBusy(false);
      }
  }, [googleLogin, navigate, state]);

  useEffect(() => {
    let active = true;
    setUnavailable(false);
    Promise.all([loadGoogle(), authAPI.googleConfig()])
      .then(([google, { data }]) => {
        if (!active) return;
        if (!data.client_id) throw new Error("Missing client ID");
        google.initialize({
          client_id: data.client_id,
          callback: ({ credential }) => active && signIn(credential),
        });
        button.current.replaceChildren();
        google.renderButton(button.current, {
          text: "continue_with", size: "large", theme: "outline",
          width: Math.min(400, button.current.clientWidth),
        });
      })
      .catch(() => {
        if (active) setUnavailable(true);
      });
    return () => { active = false; };
  }, [signIn, attempt]);

  return (
    <div className="mt-6">
      <div ref={button} className={busy || link ? "hidden" : "flex justify-center"} />
      {unavailable && (
        <button type="button" className="btn-primary w-full" onClick={() => setAttempt(n => n + 1)}>
          Retry Google sign-in
        </button>
      )}
      {link && (
        <form className="space-y-3" onSubmit={event => {
          event.preventDefault();
          signIn(link.credential, event.currentTarget.elements.password.value);
        }}>
          <label className="block text-sm">
            Enter your InsightAI password once to link Google to {link.email}.
            <input className="input-field mt-2" type="password" name="password"
              autoComplete="current-password" required />
          </label>
          <button className="btn-primary w-full" disabled={busy}>Link Google and sign in</button>
          <button type="button" disabled={busy} onClick={() => { setLink(null); setError(""); }}>
            Cancel
          </button>
        </form>
      )}
      {busy && <div role="status">Signing in with Google…</div>}
      {error && <div role="alert" className="text-sm text-red-700">{error}</div>}
      <div className="mt-5 text-center text-sm text-slate-500">or continue with email</div>
    </div>
  );
}
