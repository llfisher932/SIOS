import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import "./App.css";
import { AuthProvider } from "./auth/AuthContext";
import RequireAuth from "./auth/RequireAuth";
import Layout from "./components/Layout";
import Login from "./views/Login";
import Forgotpass from "./views/Forgotpass";
import Forgotpassreset from "./views/Forgotpassreset";
import Home from "./views/Home";
import ProfileSearch from "./views/ProfileSearch";
import ProfileDetail from "./views/ProfileDetail";
import CreateStaffProfile from "./views/CreateStaffProfile";
import SetPassword from "./views/SetPassword";
import FormResponseBrowser from "./views/FormResponseBrowser";
import FormTemplateList from "./views/FormTemplateList"
import FormTemplateManager from "./views/FormTemplateManager";
import StudentDirectory from "./views/StudentDirectory";
import StudentDetail from "./views/StudentDetail";
import StudentForm from "./views/StudentForm";
import TakeAttendance from "./views/TakeAttendance";
import FormResponseView from "./views/FormResponseView";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/login" element={<Login />} />
            <Route path="/forgot-password" element={<Forgotpass />} />
            <Route path="/reset-password" element={<Forgotpassreset />} />

            <Route element={<RequireAuth />}>
              <Route path="/set-password" element={<SetPassword />} />
              <Route path="/home" element={<Home />} />
              <Route path="/profile" element={<ProfileDetail />} />
              <Route path="/profiles" element={<ProfileSearch />} />
              <Route path="/profiles/new" element={<CreateStaffProfile />} />
              <Route path="/profiles/:id" element={<ProfileDetail />} />
              
              <Route path="/formdata" element={<FormResponseBrowser />} />
              <Route path="/formdata/:id" element={<FormResponseView />} />

              <Route path="/students" element={<StudentDirectory />} />
              <Route path="/students/attendance" element={<TakeAttendance />} />
              <Route path="/students/:id" element={<StudentDetail />} />
              <Route path="/students/:id/edit" element={<StudentForm />} />

              <Route path="/formTemplates" element={<FormTemplateList />} />
              <Route path="/formTemplateManager" element={<FormTemplateManager />} />
              <Route path="/formTemplateManager/:id" element={<FormTemplateManager />} />

            </Route>

            <Route path="*" element={<Navigate to="/home" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
