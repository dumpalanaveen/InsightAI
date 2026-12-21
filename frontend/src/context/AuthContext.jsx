import { createContext, useContext, useEffect, useState } from "react";
import { authAPI } from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem("insightai_user");
      return stored ? JSON.parse(stored) : null;
    } catch {
      localStorage.removeItem("insightai_user");
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("insightai_token");
    if (token) {
      authAPI
        .me()
        .then((res) => {
          setUser(res.data);
          localStorage.setItem("insightai_user", JSON.stringify(res.data));
        })
        .catch(() => {
          localStorage.removeItem("insightai_token");
          localStorage.removeItem("insightai_user");
          setUser(null);
        })
        .finally(() => setLoading(false));
    } else {
      localStorage.removeItem("insightai_user");
      setUser(null);
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = async (email, password) => {
    const res = await authAPI.login({ email, password });
    localStorage.setItem("insightai_token", res.data.access_token);
    localStorage.setItem("insightai_user", JSON.stringify(res.data.user));
    setUser(res.data.user);
  };

  const register = async (full_name, email, password) => {
    const res = await authAPI.register({ full_name, email, password });
    localStorage.setItem("insightai_token", res.data.access_token);
    localStorage.setItem("insightai_user", JSON.stringify(res.data.user));
    setUser(res.data.user);
  };

  const logout = () => {
    localStorage.removeItem("insightai_token");
    localStorage.removeItem("insightai_user");
    setUser(null);
  };

  const updateUser = (updates) => {
    const nextUser = { ...user, ...updates };
    localStorage.setItem("insightai_user", JSON.stringify(nextUser));
    setUser(nextUser);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
