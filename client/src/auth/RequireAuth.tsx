import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "./AuthContext";

const RequireAuth = () => {
  const { account, loading } = useAuth();
  const location = useLocation();

  // Wait for the session check so a refresh doesn't bounce signed-in users.
  if (loading) return null;

  if (!account) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  // A temporary password has to be replaced before anything else.
  if (account.mustChangePassword && location.pathname !== "/set-password") {
    return <Navigate to="/set-password" replace />;
  }
  return <Outlet />;
};

export default RequireAuth;
