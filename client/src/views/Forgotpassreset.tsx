import { Button, Divider, Link, Typography } from "@mui/material";
import { toast } from "react-toastify";
import { Link as RouterLink, useNavigate, useSearchParams } from "react-router";
import { resetPassword } from "../api/api";
import AuthCard from "../components/AuthCard";
import NewPasswordForm from "../components/NewPasswordForm";

const Forgotpassreset = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const navigate = useNavigate();

  const reset = async (password: string) => {
    if (!token) return;
    toast.success(await resetPassword(token, password));
    navigate("/login", { replace: true });
  };

  return (
    <AuthCard>
      <Typography variant="h5" component="h1">
        Choose a new password
      </Typography>

      {!token ? (
        <>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
            This reset link is missing its code. Please use the link from your email, or request a new one.
          </Typography>
          <Button component={RouterLink} to="/forgot-password" variant="contained" fullWidth sx={{ mt: 3 }}>
            Request a new link
          </Button>
        </>
      ) : (
        <NewPasswordForm onSubmit={reset} submitLabel="Update password" workingLabel="Updating password…" />
      )}

      <Divider sx={{ mt: 3, mb: 2 }} />
      <Link component={RouterLink} to="/login" variant="body2">
        Back to sign in
      </Link>
    </AuthCard>
  );
};

export default Forgotpassreset;
