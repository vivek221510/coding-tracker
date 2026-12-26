import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";

export default function Navbar() {
  const navigate = useNavigate();

  const [showSquads, setShowSquads] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const logout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);
    setErrorMessage("");
    setShowSquads(false);

    try {
      await api.post("/users/logout");

      navigate("/", { replace: true });
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || "Unable to logout. Please try again."
      );
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <header>
      <nav
        className="
          bg-zinc-900
          border-b
          border-zinc-800
          px-4
          md:px-8
          py-4
          flex
          flex-wrap
          justify-between
          items-center
          gap-4
        "
      >
        {/* Brand */}

        <Link
          to="/dashboard"
          className="
            text-violet-500
            text-xl
            font-bold
          "
        >
          CodingTracker
        </Link>

        {/* Navigation Links */}

        <div
          className="
            flex
            flex-wrap
            gap-4
            md:gap-6
            items-center
          "
        >
          <Link
            to="/dashboard"
            onClick={() => setShowSquads(false)}
            className="
              text-zinc-300
              hover:text-violet-400
              transition-colors
            "
          >
            Dashboard
          </Link>

          <Link
            to="/profile-link"
            onClick={() => setShowSquads(false)}
            className="
              text-zinc-300
              hover:text-violet-400
              transition-colors
            "
          >
            Profiles
          </Link>

          {/* Squads Dropdown */}

          <div className="relative">
            <button
              onClick={() => setShowSquads(prev => !prev)}
              aria-expanded={showSquads}
              className="
                text-zinc-300
                hover:text-violet-400
                transition-colors
              "
            >
              Squads {showSquads ? "▴" : "▾"}
            </button>

            {showSquads && (
              <div
                className="
                  absolute
                  right-0
                  mt-3
                  w-56
                  bg-zinc-900
                  border
                  border-zinc-800
                  rounded-2xl
                  shadow-xl
                  overflow-hidden
                  z-50
                "
              >
                <Link
                  to="/squads"
                  onClick={() => setShowSquads(false)}
                  className="
                    block
                    px-5
                    py-3
                    hover:bg-zinc-800
                    text-white
                    transition-colors
                  "
                >
                  📂 My Squads
                </Link>

                <Link
                  to="/squads/create"
                  onClick={() => setShowSquads(false)}
                  className="
                    block
                    px-5
                    py-3
                    hover:bg-zinc-800
                    text-white
                    transition-colors
                  "
                >
                  ➕ Create Squad
                </Link>

                <Link
                  to="/squads/join"
                  onClick={() => setShowSquads(false)}
                  className="
                    block
                    px-5
                    py-3
                    hover:bg-zinc-800
                    text-white
                    transition-colors
                  "
                >
                  🔑 Join Squad
                </Link>
              </div>
            )}
          </div>

          {/* Logout Button */}

          <button
            onClick={logout}
            disabled={loggingOut}
            className="
              bg-violet-600
              hover:bg-violet-700
              px-4
              py-2
              rounded-lg
              text-white
              transition-colors
              disabled:opacity-50
              disabled:cursor-not-allowed
            "
          >
            {loggingOut ? "Logging out..." : "Logout"}
          </button>
        </div>
      </nav>

      {/* Logout Error */}

      {errorMessage && (
        <div
          role="alert"
          className="
            bg-red-500/10
            border-b
            border-red-500/30
            text-red-400
            text-center
            px-4
            py-3
            text-sm
          "
        >
          {errorMessage}
        </div>
      )}
    </header>
  );
}
