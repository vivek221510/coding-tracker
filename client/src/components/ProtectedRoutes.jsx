import { Navigate } from "react-router-dom";
import api from "../api/axios";
import { useEffect, useState } from "react";

export default function ProtectedRoute({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");

  const checkAuth = async () => {
    setIsAuthenticated(null);
    setErrorMessage("");

    try {
      await api.get("/users/current-user");

      setIsAuthenticated(true);
    } catch (error) {
      if (error.response?.status === 401) {
        setIsAuthenticated(false);
      } else {
        setErrorMessage(
          error.response?.data?.message ||
            "Unable to verify authentication. Please try again."
        );
      }
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  // Authentication Error

  if (errorMessage) {
    return (
      <div
        className="
          min-h-screen
          bg-zinc-950
          text-white
          flex
          flex-col
          items-center
          justify-center
          gap-4
          px-6
        "
      >
        <p className="text-red-400 text-center">{errorMessage}</p>

        <button
          onClick={checkAuth}
          className="
            bg-violet-600
            hover:bg-violet-700
            px-5
            py-2
            rounded-xl
            transition-all
          "
        >
          Retry
        </button>
      </div>
    );
  }

  // Authentication Loading

  if (isAuthenticated === null) {
    return (
      <div
        className="
          min-h-screen
          bg-zinc-950
          text-white
          flex
          items-center
          justify-center
        "
      >
        Verifying authentication...
      </div>
    );
  }

  // Authentication Result

  return isAuthenticated ? children : <Navigate to="/" replace />;
}
