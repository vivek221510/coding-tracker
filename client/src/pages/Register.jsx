import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../api/axios.js";

function Register() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const handleChange = e => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async e => {
    e.preventDefault();

    setErrorMessage("");
    setSuccessMessage("");
    setLoading(true);

    try {
      await api.post("/users/register", formData);

      setSuccessMessage("Account created successfully");

      setTimeout(() => {
        navigate("/");
      }, 1500);
    } catch (error) {
      setErrorMessage(error.response?.data?.message || "Something went wrong");

      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center px-6">
      <div className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl p-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white">
            Coding<span className="text-violet-500">Tracker</span>
          </h1>

          <p className="text-zinc-400 mt-3">
            Create your account and start tracking progress.
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label htmlFor="username" className="block text-zinc-300 mb-2">
              Username
            </label>

            <input
              id="username"
              type="text"
              name="username"
              value={formData.username}
              onChange={handleChange}
              required
              className="
                w-full
                bg-zinc-950
                text-white
                border
                border-zinc-800
                rounded-xl
                px-4
                py-3
                focus:outline-none
                focus:border-violet-500
              "
            />
          </div>

          <div className="mb-4">
            <label htmlFor="email" className="block text-zinc-300 mb-2">
              Email
            </label>

            <input
              id="email"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              className="
                w-full
                bg-zinc-950
                text-white
                border
                border-zinc-800
                rounded-xl
                px-4
                py-3
                focus:outline-none
                focus:border-violet-500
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
              value={formData.password}
              onChange={handleChange}
              required
              className="
                w-full
                bg-zinc-950
                text-white
                border
                border-zinc-800
                rounded-xl
                px-4
                py-3
                focus:outline-none
                focus:border-violet-500
              "
            />
          </div>

          {successMessage && (
            <div
              className="
                bg-green-500/10
                border
                border-green-500
                text-green-400
                p-3
                rounded-xl
                mb-4
              "
            >
              {successMessage}
            </div>
          )}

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
            {successMessage
              ? "Registered"
              : loading
                ? "Registering..."
                : "Register"}
          </button>
        </form>

        <p className="text-zinc-400 text-center mt-6">
          Already have an account?
          <Link to="/" className="text-violet-500 ml-2 hover:underline">
            Login
          </Link>
        </p>
      </div>
    </div>
  );
}

export default Register;
