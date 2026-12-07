
import React, {
  createContext,
  useContext,
  useState
} from "react";

import api from "../api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem("school_user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [loading] = useState(false);

  async function signup(userData) {
    try {
      const response = await api.post("/auth/register", userData);
      const payload = response.data;

      if (!payload?.success || !payload?.user) {
        throw new Error(
          payload?.message || "Impossible de créer le compte."
        );
      }

      // Inscription sans connexion automatique.
      return payload;
    } catch (error) {
      throw new Error(
        error.response?.data?.message ||
        error.message ||
        "Erreur lors de l'inscription."
      );
    }
  }

  async function login(credentials) {
    try {
      const response = await api.post("/auth/login", credentials);
      const payload = response.data;

      if (!payload?.success || !payload?.token || !payload?.user) {
        throw new Error(
          payload?.message || "Réponse de connexion invalide."
        );
      }

      const connectedUser = payload.user;

      if (!["admin", "teacher", "student"].includes(connectedUser.role)) {
        throw new Error("Rôle utilisateur non autorisé.");
      }

      localStorage.setItem("token", payload.token);
      localStorage.setItem("school_token", payload.token);
      localStorage.setItem(
        "school_user",
        JSON.stringify(connectedUser)
      );

      setUser(connectedUser);

      return connectedUser;
    } catch (error) {
      throw new Error(
        error.response?.data?.message ||
        error.message ||
        "Erreur lors de la connexion."
      );
    }
  }

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("school_token");
    localStorage.removeItem("school_user");
    setUser(null);
  }

  const value = {
    user,
    loading,
    login,
    signup,
    logout,
    setUser,
    isAdmin: user?.role === "admin",
    isTeacher: user?.role === "teacher",
    isStudent: user?.role === "student"
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth doit être utilisé dans AuthProvider."
    );
  }

  return context;
}
