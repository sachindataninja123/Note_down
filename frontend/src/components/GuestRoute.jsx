import { useSelector } from "react-redux";
import { Navigate, useSearchParams } from "react-router-dom";
import PulseMark from "./PulseMark";

export default function GuestRoute({ children }) {
  const { isAuthenticated, isAuthChecked } = useSelector(
    (state) => state.auth,
  );
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get("redirect");

  if (!isAuthChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <PulseMark variant="loading" className="h-7 w-28" />
      </div>
    );
  }

  return isAuthenticated ? (
    <Navigate to={redirectTo || "/"} replace />
  ) : (
    children
  );
}
