import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ children }) {
  const location = useLocation();
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500">
        Loading...
      </div>
    );
  }

  if (!user)
    return (
      <Navigate
        to="/login"
        state={{
          question: location.state?.question,
          from: location.pathname + location.search,
        }}
        replace
      />
    );
  return children;
}
