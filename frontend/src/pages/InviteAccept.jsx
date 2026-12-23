import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import { Loader2, CheckCircle2, XCircle, Mail } from "lucide-react";
import invitationService from "../features/invitation/invitationService";
import PulseMark from "../components/PulseMark";
import ThemeToggle from "../components/ThemeToggle";

export default function InviteAccept() {
  const { token } = useParams();
  const navigate = useNavigate();

  const {
    isAuthenticated,
    user,
    isLoading: authLoading,
  } = useSelector((state) => state.auth);

  const [invite, setInvite] = useState(null);
  const [isFetching, setIsFetching] = useState(true);
  const [fetchError, setFetchError] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState(null); // "accepted" | "rejected" | null

  // Fetch invite info first — this alone tells us where to route the user.
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const res = await invitationService.getInviteInfo(token);
        if (!cancelled) setInvite(res.data);
      } catch (err) {
        if (!cancelled) {
          setFetchError(
            err.response?.data?.message || "This invitation link is invalid",
          );
        }
      } finally {
        if (!cancelled) setIsFetching(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [token]);

  // Once we know the invite + auth state, decide where the user needs to go.
  useEffect(() => {
    if (isFetching || authLoading || !invite || fetchError) return;
    if (invite.status !== "pending") return; // handled in render below

    const redirectPath = `/invite/${token}`;

    if (!isAuthenticated) {
      if (invite.userExists) {
        navigate(
          `/login?redirect=${encodeURIComponent(redirectPath)}&email=${encodeURIComponent(
            invite.email,
          )}`,
          { replace: true },
        );
      } else {
        navigate(
          `/register?redirect=${encodeURIComponent(redirectPath)}&email=${encodeURIComponent(
            invite.email,
          )}`,
          { replace: true },
        );
      }
    }
    // If authenticated, stay on this page — render below handles
    // both the "email matches" and "email mismatch" cases.
  }, [
    isFetching,
    authLoading,
    invite,
    fetchError,
    isAuthenticated,
    navigate,
    token,
  ]);

  const handleAccept = async () => {
    setIsProcessing(true);
    try {
      await invitationService.acceptInvite(token);
      toast.success(`Welcome to ${invite.workspace?.name}! 🎉`);
      setResult("accepted");
      setTimeout(() => navigate("/", { replace: true }), 1200);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to accept invitation");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReject = async () => {
    setIsProcessing(true);
    try {
      await invitationService.rejectInvite(token);
      toast.success("Invitation declined");
      setResult("rejected");
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Failed to decline invitation",
      );
    } finally {
      setIsProcessing(false);
    }
  };

  // ---- Render states ----

  if (isFetching || authLoading) {
    return (
      <CenteredShell>
        <Loader2 className="w-6 h-6 animate-spin text-brand-600" />
        <p className="text-sm text-ink-400 mt-3">Loading invitation…</p>
      </CenteredShell>
    );
  }

  if (fetchError) {
    return (
      <CenteredShell>
        <XCircle className="w-10 h-10 text-danger-600 mb-3" />
        <p className="text-ink-900 font-semibold">{fetchError}</p>
        <Link
          to="/"
          className="mt-4 text-sm font-semibold text-brand-600 hover:text-brand-700"
        >
          Go to dashboard
        </Link>
      </CenteredShell>
    );
  }

  if (invite.status !== "pending" || result) {
    const statusToShow = result || invite.status;
    const isAccepted = statusToShow === "accepted";
    const isRejected = statusToShow === "rejected";
    const isExpired = statusToShow === "expired";

    return (
      <CenteredShell>
        {isAccepted ? (
          <CheckCircle2 className="w-10 h-10 text-success-600 mb-3" />
        ) : (
          <XCircle className="w-10 h-10 text-ink-400 mb-3" />
        )}
        <p className="text-ink-900 font-semibold">
          {isAccepted && "You've joined the workspace!"}
          {isRejected && "Invitation declined"}
          {isExpired && "This invitation has expired"}
        </p>
        <Link
          to="/"
          className="mt-4 text-sm font-semibold text-brand-600 hover:text-brand-700"
        >
          Go to dashboard
        </Link>
      </CenteredShell>
    );
  }

  // Authenticated, invite pending — but logged in as the wrong account.
  if (isAuthenticated && user?.email !== invite.email) {
    return (
      <CenteredShell>
        <Mail className="w-10 h-10 text-warning-600 mb-3" />
        <p className="text-ink-900 font-semibold text-center">
          This invite was sent to{" "}
          <span className="text-brand-600">{invite.email}</span>
        </p>
        <p className="text-sm text-ink-400 mt-1 text-center">
          You're logged in as {user?.email}. Log out and sign in with the
          invited email to accept.
        </p>
        <Link
          to={`/login?redirect=${encodeURIComponent(`/invite/${token}`)}&email=${encodeURIComponent(
            invite.email,
          )}`}
          className="mt-4 text-sm font-semibold text-brand-600 hover:text-brand-700"
        >
          Switch account
        </Link>
      </CenteredShell>
    );
  }

  // Authenticated, correct email, pending invite — show Accept/Reject.
  return (
    <CenteredShell>
      <div className="mb-3 inline-flex items-center justify-center">
        <PulseMark className="h-6 w-24" />
      </div>
      <h1 className="text-xl font-bold text-ink-900 text-center">
        Join "{invite.workspace?.name}"
      </h1>
      <p className="text-sm text-ink-400 mt-2 text-center">
        You've been invited as a{" "}
        <span className="font-semibold text-ink-900">{invite.role}</span>.
      </p>

      <div className="flex gap-3 mt-6 w-full">
        <button
          type="button"
          onClick={handleReject}
          disabled={isProcessing}
          className="flex-1 py-3 rounded-xl text-sm font-semibold text-ink-600 bg-canvas border border-line hover:text-ink-900 transition disabled:opacity-50 cursor-pointer"
        >
          Decline
        </button>
        <button
          type="button"
          onClick={handleAccept}
          disabled={isProcessing}
          className="flex-1 py-3 rounded-xl text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 transition disabled:opacity-50 flex items-center justify-center cursor-pointer"
        >
          {isProcessing ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            "Accept Invite"
          )}
        </button>
      </div>
    </CenteredShell>
  );
}

function CenteredShell({ children }) {
  return (
    <div className="relative min-h-screen w-full bg-canvas flex items-center justify-center p-6">
      <div className="absolute right-5 top-5">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-sm bg-surface border border-line rounded-2xl p-8 flex flex-col items-center shadow-card">
        {children}
      </div>
    </div>
  );
}
