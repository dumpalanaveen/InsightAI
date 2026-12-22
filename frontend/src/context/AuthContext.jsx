import { createContext, useCallback, useContext, useEffect, useState } from "react";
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
    function sync(event) {
      if (event.key === "insightai_user" || event.key === null) {
        setUser(event.newValue ? JSON.parse(event.newValue) : null);
      }
    }
    window.addEventListener("storage", sync);
    const token = localStorage.getItem("insightai_token");
    if (token) {
      authAPI
        .me()
        .then((res) => {
          if (localStorage.getItem("insightai_token") !== token) return;
          setUser(res.data);
          localStorage.setItem("insightai_user", JSON.stringify(res.data));
        })
        .catch((error) => {
          if (error.response?.status === 401 && !localStorage.getItem("insightai_token")) setUser(null);
        })
        .finally(() => setLoading(false));
    } else {
      localStorage.removeItem("insightai_user");
      setUser(null);
      setLoading(false);
    }
    return () => window.removeEventListener("storage", sync);
  }, []);

  const saveSession = useCallback(({ data }) => {
    localStorage.setItem("insightai_token", data.access_token);
    localStorage.setItem("insightai_user", JSON.stringify(data.user));
    setUser(data.user);
  }, []);

  const login = (email, password) => authAPI.login({ email, password }).then(saveSession);
  const register = (full_name, email, password) =>
    authAPI.register({ full_name, email, password }).then(saveSession);
  const googleLogin = useCallback(
    (credential, password) => authAPI.google(credential, password).then(saveSession), [saveSession],
  );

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
    <AuthContext.Provider value={{ user, loading, login, register, googleLogin, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
