import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Mail,
  ShieldCheck,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  forgotPassword,
  verifyOtp,
  resetPassword,
  clearResetFlow,
} from "../features/auth/authSlice";
import ThemeToggle from "../components/ThemeToggle";

export default function ForgotPassword() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { isLoading, otpSent, otpVerified, resetToken } = useSelector(
    (state) => state.auth,
  );

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    return () => {
      dispatch(clearResetFlow());
    };
  }, [dispatch]);

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error("Please enter your email address");
      return;
    }

    const promise = dispatch(forgotPassword(email.trim())).unwrap();
    toast.promise(promise, {
      loading: "Sending OTP to your email...",
      success: "If an account exists, a 6-digit code has been sent!",
      error: (err) => err || "Failed to send reset OTP",
    });
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!otp.trim() || otp.trim().length !== 6) {
      toast.error("Please enter the 6-digit OTP");
      return;
    }

    const promise = dispatch(
      verifyOtp({ email: email.trim(), otp: otp.trim() }),
    ).unwrap();

    toast.promise(promise, {
      loading: "Verifying code...",
      success: "Code verified successfully!",
      error: (err) => err || "Invalid or expired OTP",
    });
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    const promise = dispatch(
      resetPassword({ resetToken, newPassword }),
    ).unwrap();

    toast.promise(promise, {
      loading: "Resetting password...",
      success: "Password reset successfully! Please sign in.",
      error: (err) => err || "Failed to reset password",
    });

    try {
      await promise;
      navigate("/login", { replace: true });
    } catch {
      // Handled by toast
    }
  };

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center bg-canvas p-6 text-ink-900">
      <div className="absolute right-5 top-5">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md">
        <div className="mb-7 text-center">
          <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-brand-100 bg-brand-50 text-brand-600 shadow-card">
            {!otpSent ? (
              <Mail className="h-6 w-6" />
            ) : !otpVerified ? (
              <ShieldCheck className="h-6 w-6" />
            ) : (
              <KeyRound className="h-6 w-6" />
            )}
          </div>

          <h1 className="text-2xl font-extrabold tracking-tight text-ink-900 sm:text-3xl">
            {!otpSent
              ? "Forgot Password"
              : !otpVerified
                ? "Verify Security Code"
                : "Set New Password"}
          </h1>

          <p className="mt-2 text-sm text-ink-400">
            {!otpSent
              ? "Enter your registered email address to receive a verification code."
              : !otpVerified
                ? `Enter the 6-digit code sent to ${email}.`
                : "Enter your new account password below."}
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-6 sm:p-7 shadow-card">
          {!otpSent && (
            <form onSubmit={handleSendOtp} className="space-y-5">
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-ink-400">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  required
                  className="w-full rounded-xl border border-line bg-subtle px-4 py-3 text-sm text-ink-900 placeholder:text-ink-400 outline-none focus:border-brand-600 focus:bg-surface transition"
                />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="flex w-full items-center justify-center rounded-xl bg-brand-600 py-3 text-sm font-semibold text-white shadow-[0_6px_18px_rgba(67,45,215,0.22)] transition hover:bg-brand-700 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
              >
                {isLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  "Send Reset Code"
                )}
              </button>
            </form>
          )}

          {otpSent && !otpVerified && (
            <form onSubmit={handleVerifyOtp} className="space-y-5">
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-ink-400">
                  6-Digit Verification Code
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  placeholder="123456"
                  required
                  className="w-full rounded-xl border border-line bg-subtle px-4 py-3 text-center font-mono text-xl tracking-[0.4em] text-ink-900 placeholder:text-ink-400 outline-none focus:border-brand-600 focus:bg-surface transition"
                />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="flex w-full items-center justify-center rounded-xl bg-brand-600 py-3 text-sm font-semibold text-white shadow-[0_6px_18px_rgba(67,45,215,0.22)] transition hover:bg-brand-700 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
              >
                {isLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  "Verify Code"
                )}
              </button>

              <button
                type="button"
                onClick={handleSendOtp}
                disabled={isLoading}
                className="block w-full pt-1 text-center text-xs font-semibold text-brand-600 hover:text-brand-700 cursor-pointer"
              >
                Resend verification code
              </button>
            </form>
          )}

          {otpVerified && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-ink-400">
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    minLength={6}
                    className="w-full rounded-xl border border-line bg-subtle px-4 py-3 pr-12 text-sm text-ink-900 placeholder:text-ink-400 outline-none focus:border-brand-600 focus:bg-surface transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-ink-400 hover:text-ink-900 transition cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-ink-400">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full rounded-xl border border-line bg-subtle px-4 py-3 text-sm text-ink-900 placeholder:text-ink-400 outline-none focus:border-brand-600 focus:bg-surface transition"
                />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="flex w-full items-center justify-center rounded-xl bg-brand-600 py-3 text-sm font-semibold text-white shadow-[0_6px_18px_rgba(67,45,215,0.22)] transition hover:bg-brand-700 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
              >
                {isLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  "Reset & Log In"
                )}
              </button>
            </form>
          )}
        </div>

        <div className="mt-6 text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-400 hover:text-ink-900 transition"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
