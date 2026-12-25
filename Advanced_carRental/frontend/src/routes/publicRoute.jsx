import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/authContext";
import Welcome from "../pages/home/Welcome";

const PublicRoute = () => {
  const { user, isLoading } = useAuth();
  const { pathname } = useLocation();

  if (isLoading) return <p className="p-8 text-center">Loading...</p>;
  if (user) return <Navigate to="/dashboard" replace />;
  if (pathname === "/") return <Welcome />;

  return <Outlet />;
};

export default PublicRoute;
