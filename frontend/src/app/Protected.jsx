import { Navigate } from "react-router";
import { useAuth } from "../contexts/AuthContext.js";
import AppLayout from "../AppLayout.jsx";
export default function Protected() {
  const { user, expired } = useAuth();
  return user ? (
    <AppLayout />
  ) : (
    <Navigate to={expired ? "/session-expired" : "/login"} replace />
  );
}
