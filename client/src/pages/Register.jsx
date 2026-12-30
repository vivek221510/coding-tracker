import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios.js";

const inputStyle = `
  w-full
  bg-zinc-950
  border
  border-zinc-700
  rounded-xl
  px-4
  py-3
  text-white
  caret-white
  cursor-text
  focus:border-violet-400
  focus:outline-2
  focus:outline-violet-400
  focus:outline-offset-2
`;

const linkStyle = "text-sm text-violet-400 disabled:text-zinc-500";

const fields = [
  ["username", "Username", "text", "username"],
  ["email", "Email", "email", "email"],
  ["password", "Password", "password", "new-password"],
];

export default function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
  });

  const [verifying, setVerifying] = useState(false);
  const [code, setCode] = useState("");
  const [seconds, setSeconds] = useState(0);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const email = form.email.trim().toLowerCase();
  const loading = Boolean(busy);

  // Resend OTP countdown
  useEffect(() => {
    if (seconds <= 0) return;

    const timer = setTimeout(() => {
      setSeconds(seconds - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [seconds]);

  // Switch between registration and OTP screens
  function changeStep(next) {
    setVerifying(next);
    setCode("");
    setError("");
    setNotice("");
  }

  // Send OTP
  async function sendCode() {
    setBusy("sending");
    setError("");
    setNotice("");

    try {
      await api.post("/users/register/code", { email }, { timeout: 60000 });

      changeStep(true);
      setSeconds(60);

      if (verifying) {
        setNotice("Check your inbox for the latest code.");
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not send code. Try again."
      );
    } finally {
      setBusy("");
    }
  }

  // Handle registration
  async function handleSubmit(event) {
    event.preventDefault();

    if (loading) return;

    if (!form.username.trim() || !form.password.trim() || !email) {
      setError("Enter a username, email and password.");
      return;
    }

    // First step - request OTP
    if (!verifying) {
      return sendCode();
    }

    // Second step - verify OTP and create account
    setBusy("checking");
    setError("");
    setNotice("");

    try {
      await api.post("/users/register", {
        ...form,
        email,
        code,
      });

      navigate("/", { replace: true });
    } catch (err) {
      if (err.response?.status === 409) {
        changeStep(false);
      }

      setError(
        err.response?.data?.message || "Registration failed. Try again."
      );
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center px-5 py-8">
      <div className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl p-7">
        <h1 className="text-4xl font-bold text-white">
          Coding
          <span className="text-violet-500">Tracker</span>
        </h1>

        <p className="text-zinc-400 mt-3 mb-6 break-words">
          {verifying
            ? `If your email is new, check ${email} for a 6-digit code. It expires in 10 minutes.`
            : "Create your account and start tracking progress."}
        </p>

        <form onSubmit={handleSubmit} className="space-y-5">
          {!verifying ? (
            // Registration form
            fields.map(([name, label, type, complete]) => (
              <div key={name}>
                <label htmlFor={name} className="block text-zinc-300 mb-2">
                  {label}
                </label>

                <input
                  id={name}
                  name={name}
                  type={type}
                  autoComplete={complete}
                  value={form[name]}
                  required
                  disabled={loading}
                  className={inputStyle}
                  onChange={e => {
                    if (name === "email") {
                      setSeconds(0);
                    }

                    setForm({
                      ...form,
                      [name]: e.target.value,
                    });
                  }}
                />
              </div>
            ))
          ) : (
            // OTP verification form
            <div>
              <label htmlFor="code" className="block text-zinc-300 mb-2">
                Verification code
              </label>

              <input
                id="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                pattern="[0-9]{6}"
                required
                autoFocus
                disabled={loading}
                value={code}
                onChange={e =>
                  setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                className={inputStyle + " text-center text-2xl tracking-widest"}
              />

              <div className="flex justify-between mt-3">
                <button
                  type="button"
                  className={linkStyle}
                  disabled={loading}
                  onClick={() => changeStep(false)}
                >
                  Edit details
                </button>

                <button
                  type="button"
                  className={linkStyle}
                  disabled={loading || seconds > 0}
                  onClick={sendCode}
                >
                  {seconds ? `Resend in ${seconds}s` : "Resend code"}
                </button>
              </div>
            </div>
          )}

          {/* Error message */}

          {error && (
            <p role="alert" className="text-red-400">
              {error}
            </p>
          )}

          {/* Success message */}

          {notice && (
            <p role="status" className="text-green-400">
              {notice}
            </p>
          )}

          {/* Submit button */}

          <button
            type="submit"
            disabled={loading || (verifying && code.length !== 6)}
            className="
              w-full
              bg-violet-600
              hover:bg-violet-700
              py-3
              rounded-xl
              text-white
              font-medium
              disabled:opacity-50
            "
          >
            {busy === "sending"
              ? "Sending code…"
              : busy === "checking"
                ? "Verifying…"
                : verifying
                  ? "Verify & create account"
                  : "Send verification code"}
          </button>

          {!verifying && (
            <button
              type="button"
              className={linkStyle + " block mx-auto"}
              disabled={loading}
              onClick={e => {
                if (e.currentTarget.form.reportValidity()) {
                  changeStep(true);
                }
              }}
            >
              I already have a code
            </button>
          )}
        </form>

        <p className="text-zinc-400 text-center mt-6">
          Already have an account?
          <Link to="/" className="text-violet-400 ml-2 hover:underline">
            Login
          </Link>
        </p>
      </div>
    </div>
  );
}
