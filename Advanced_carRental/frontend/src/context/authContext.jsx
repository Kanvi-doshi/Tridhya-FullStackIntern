import { createContext, useContext, useEffect, useState } from "react";

import {
  loginUser,
  registerUser,
  refreshToken,
  logoutUser,
  forgotPassword as forgotPasswordRequest,
  resetPassword as resetPasswordRequest,
} from "../service/auth.service.js";

import { setAccessToken } from "../service/api.js";

const AuthContext = createContext(null);

// Prevent duplicate refresh requests during React StrictMode initialization.
let sessionRestorePromise = null;

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Restore the user's session when the application starts.
  useEffect(() => {
    let isMounted = true;

    const restoreSession = async () => {
      try {
        if (!sessionRestorePromise) {
          sessionRestorePromise = refreshToken().finally(() => {
            sessionRestorePromise = null;
          });
        }

        const response = await sessionRestorePromise;

        if (!isMounted) return;

        setAccessToken(response.accessToken);

        // User information is cached for UI restoration.
        const storedUser = sessionStorage.getItem("user");

        if (storedUser) {
          setUser(JSON.parse(storedUser));
        }
      } catch {
        setAccessToken(null);
        sessionStorage.removeItem("user");

        if (isMounted) {
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    restoreSession();

    return () => {
      isMounted = false;
    };
  }, []);

  // LOGIN
  const login = async (credentials) => {
    const response = await loginUser(credentials);

    setAccessToken(response.accessToken);

    sessionStorage.setItem("user", JSON.stringify(response.user));

    setUser(response.user);

    return response;
  };

  // REGISTER
  const register = async (userData) => {
    return await registerUser(userData);
  };

  // LOGOUT
  const logout = async () => {
    try {
      await logoutUser();
    } finally {
      setAccessToken(null);
      sessionStorage.removeItem("user");
      setUser(null);
    }
  };

  // FORGOT PASSWORD
  const forgotPassword = async (email) => {
    return await forgotPasswordRequest(email);
  };

  // RESET PASSWORD
  const resetPassword = async (token, newPassword) => {
    const response = await resetPasswordRequest(token, newPassword);

    setAccessToken(null);
    sessionStorage.removeItem("user");
    setUser(null);

    return response;
  };

  const value = {
    user,
    isLoading,
    isAuthenticated: !!user,
    login,
    register,
    logout,
    forgotPassword,
    resetPassword,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// Custom hook
export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
};
