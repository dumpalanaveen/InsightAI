import Brand from "./Brand";
import GoogleSignIn from "./GoogleSignIn";
export default function AuthPage({ register, children }) {
  return (
    <main className="auth-page">
      <section>
        <Brand />
        <h1>
          {register
            ? "Your data workspace starts here."
            : "Pick up where you left off."}
        </h1>
        <img src="/analysis-laptop.png" className="auth-visual" alt="" />
      </section>
      <section>
        <div>
          <h2>{register ? "Create your account" : "Welcome back"}</h2>
          <p>
            {register
              ? "Get started with InsightAI."
              : "Log in to access your workspace."}
          </p>
          <GoogleSignIn />
          {children}
        </div>
      </section>
    </main>
  );
}
