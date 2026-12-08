import { Typography } from "@mui/material";
import { toast } from "react-toastify";
import { Navigate, useNavigate } from "react-router";
import { setNewPassword } from "../api/api";
import { useAuth } from "../auth/AuthContext";
import AuthCard from "../components/AuthCard";
import BrandMark from "../components/BrandMark";
import NewPasswordForm from "../components/NewPasswordForm";

// First sign-in for staff created with a temporary password. RequireAuth sends them here.
const SetPassword = () => {
  const { account, refresh } = useAuth();
  const navigate = useNavigate();

  if (!account?.mustChangePassword) return <Navigate to="/home" replace />;

  const save = async (password: string) => {
    await setNewPassword(password);
    await refresh();
    toast.success("Password saved.");
    navigate("/home", { replace: true });
  };

  return (
    <AuthCard>
      <BrandMark size={72} />
      <Typography variant="h5" component="h1" sx={{ mt: 2 }}>
        Set a New Password
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 1 }}>
        You signed in with a temporary password. Choose a new password to continue.
      </Typography>
      <NewPasswordForm onSubmit={save} submitLabel="Save Password" workingLabel="Saving…" />
    </AuthCard>
  );
};

export default SetPassword;
