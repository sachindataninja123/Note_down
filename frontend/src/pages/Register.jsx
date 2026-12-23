import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { register, resetAuthStatus } from "../features/auth/authSlice";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import PulseMark from "../components/PulseMark";
import ThemeToggle from "../components/ThemeToggle";

export default function Register() {
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get("redirect");
  const prefillEmail = searchParams.get("email") || "";

  const [formData, setFormData] = useState({
    name: "",
    email: prefillEmail,
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const { name, email, password } = formData;

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { isLoading, isError, isSuccess, message } = useSelector(
    (state) => state.auth,
  );

  useEffect(() => {
    if (isError && message) {
      toast.error(message);
    }
  }, [isError, message]);

  useEffect(() => {
    if (isSuccess) {
      toast.success("Account created successfully! 🎉");

      const params = new URLSearchParams();
      if (redirectTo) params.set("redirect", redirectTo);
      if (prefillEmail) params.set("email", prefillEmail);

      navigate(`/login${params.toString() ? `?${params}` : ""}`, {
        replace: true,
      });
    }
  }, [isSuccess, navigate, redirectTo, prefillEmail]);

  useEffect(() => {
    return () => {
      dispatch(resetAuthStatus());
    };
  }, [dispatch]);

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name || !email || !password) {
      toast.error("All fields are required");
      return;
    }
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    dispatch(register({ name, email, password }));
  };

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center bg-canvas p-6 text-ink-900">
      <div className="absolute right-5 top-5">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md">
        <div className="mb-7 text-center">
          <div className="mb-3 inline-flex items-center justify-center">
            <PulseMark className="h-7 w-28" />
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-ink-900">
            Task<span className="text-brand-600">Pulse</span>
          </h1>

          <p className="mt-2 text-sm text-ink-400">
            Start organizing your tasks, workspaces, and study notes.
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-6 sm:p-7 shadow-card">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-ink-400">
                Full Name
              </label>

              <input
                type="text"
                name="name"
                value={name}
                onChange={handleChange}
                placeholder="Alex Johnson"
                autoComplete="name"
                required
                className="w-full rounded-xl border border-line bg-subtle px-4 py-3 text-sm text-ink-900 placeholder:text-ink-400 outline-none focus:border-brand-600 focus:bg-surface transition"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-ink-400">
                Email Address
              </label>

              <input
                type="email"
                name="email"
                value={email}
                onChange={handleChange}
                placeholder="name@example.com"
                autoComplete="email"
                required
                className="w-full rounded-xl border border-line bg-subtle px-4 py-3 text-sm text-ink-900 placeholder:text-ink-400 outline-none focus:border-brand-600 focus:bg-surface transition"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-ink-400">
                Password
              </label>

              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={password}
                  onChange={handleChange}
                  placeholder="At least 6 characters"
                  autoComplete="new-password"
                  minLength={6}
                  required
                  className="w-full rounded-xl border border-line bg-subtle px-4 py-3 pr-12 text-sm text-ink-900 placeholder:text-ink-400 outline-none focus:border-brand-600 focus:bg-surface transition"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-ink-400 hover:text-ink-900 transition cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="flex w-full items-center justify-center rounded-xl bg-brand-600 py-3 text-sm font-semibold text-white shadow-[0_6px_18px_rgba(67,45,215,0.22)] transition hover:bg-brand-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              {isLoading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                "Get Started"
              )}
            </button>
          </form>
        </div>

        <p className="mt-6 text-center text-sm text-ink-400">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-semibold text-brand-600 hover:text-brand-700"
          >
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
