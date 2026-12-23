import { useSelector } from "react-redux";
import { Navigate, useLocation } from "react-router-dom";
import PulseMark from "./PulseMark";

export default function ProtectedRoute({ children }) {
  const { isAuthenticated, isAuthChecked } = useSelector((state) => state.auth);
  const location = useLocation();

  if (!isAuthChecked) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-canvas">
        <div className="flex flex-col items-center gap-3">
          <PulseMark variant="loading" className="h-7 w-28" />
          <p className="text-xs font-medium text-ink-400">
            Checking your session...
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    const redirectPath = location.pathname + location.search;
    return (
      <Navigate
        to={`/login?redirect=${encodeURIComponent(redirectPath)}`}
        replace
      />
    );
  }

  return children;
}
