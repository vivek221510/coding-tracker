import React, { useState } from "react";
import api from "../api/axios";
import { useNavigate, Link } from "react-router-dom";

function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async e => {
    e.preventDefault();

    setErrorMessage("");
    setLoading(true);

    try {
      await api.post("/users/login", {
        email,
        password,
      });

      navigate("/dashboard");
    } catch (error) {
      setErrorMessage(error.response?.data?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center px-6">
      <div className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl p-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white">CodingTracker</h1>

          <p className="text-zinc-400 mt-3">Track. Improve. Repeat.</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label htmlFor="email" className="block text-zinc-300 mb-2">
              Email
            </label>

            <input
              id="email"
              type="email"
              name="email"
              value={email}
              onChange={e => {
                setEmail(e.target.value);
              }}
              required
              className="
                w-full
                bg-zinc-950
                border
                border-zinc-800
                rounded-xl
                px-4
                text-white
                py-3
               caret-white
                cursor-text
                focus:border-violet-400
                focus:outline-2
                focus:outline-violet-400
                focus:outline-offset-2
              "
            />
          </div>

          <div className="mb-6">
            <label htmlFor="password" className="block text-zinc-300 mb-2">
              Password
            </label>

            <input
              id="password"
              type="password"
              name="password"
              value={password}
              onChange={e => {
                setPassword(e.target.value);
              }}
              required
              className="
                w-full
                bg-zinc-950
                border
                border-zinc-800
                rounded-xl
                px-4
                py-3
               caret-white
                cursor-text
                focus:border-violet-400
                focus:outline-2
                focus:outline-violet-400
                focus:outline-offset-2
                text-white
              "
            />
          </div>

          {errorMessage && (
            <div
              className="
                bg-red-500/10
                border
                border-red-500
                text-red-400
                p-3
                rounded-xl
                mb-4
              "
            >
              {errorMessage}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="
              w-full
              bg-violet-600
              hover:bg-violet-700
              py-3
              rounded-xl
              font-medium
              text-white
              transition-all
              disabled:opacity-50
              disabled:cursor-not-allowed
            "
          >
            {loading ? "Logging in..." : "Login"}
          </button>

          <p className="text-zinc-400 text-center mt-6">
            Don't have an account?
            <Link
              to="/register"
              className="text-violet-500 ml-2 hover:underline"
            >
              Register
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}

export default Login;
