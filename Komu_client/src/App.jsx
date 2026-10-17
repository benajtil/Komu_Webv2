import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import RoleProtectedRoute from "./components/RoleProtectedRoute";
import PublicOnlyRoute from "./components/PublicOnlyRoute";

import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import FeedPage from "./pages/FeedPage";
import VerificationDashboardPage from "./pages/VerificationDashboardPage";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import SearchResultsPage from "./pages/SeachResultsPage";
import ProfilePage from "./pages/ProfilePage";
import EditProfilePage from "./pages/EditProfilePage";
import ProfileSettingsPage from "./pages/ProfileSettingsPage";
import TopNavbar from "./components/TopNavbar";
import ConcernSubmissionPage from "./pages/ConcernSubmissionPage";

export default function App() {
  const location = useLocation();

  const hideNavbarRoutes = ["/login", "/register"];
  const shouldHideNavbar = hideNavbarRoutes.includes(location.pathname);

  return (
    <div className="app-shell">
      {!shouldHideNavbar && <TopNavbar />}

      <main className="app-main">
        <Routes>
          <Route path="/" element={<Navigate to="/feed" replace />} />

          <Route
            path="/login"
            element={
              <PublicOnlyRoute>
                <LoginPage />
              </PublicOnlyRoute>
            }
          />

          <Route
            path="/register"
            element={
              <PublicOnlyRoute>
                <RegisterPage />
              </PublicOnlyRoute>
            }
          />
          <Route
            path="/concerns"
            element={
              <ProtectedRoute>
                <ConcernSubmissionPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/search"
            element={
              <ProtectedRoute>
                <SearchResultsPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/feed"
            element={
              <ProtectedRoute>
                <FeedPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/profile/edit"
            element={
              <ProtectedRoute>
                <EditProfilePage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/profile/settings"
            element={
              <ProtectedRoute>
                <ProfileSettingsPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/profile/:id"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin-dashboard"
            element={
              <RoleProtectedRoute
                allowedRoles={["super_admin", "municipal_admin", "barangay_admin"]}
              >
                <AdminDashboardPage />
              </RoleProtectedRoute>
            }
          />

          <Route
            path="/verification"
            element={
              <RoleProtectedRoute
                allowedRoles={["barangay_admin", "municipal_admin", "super_admin"]}
              >
                <VerificationDashboardPage />
              </RoleProtectedRoute>
            }
          />

          <Route path="*" element={<h2>404 - Page not found</h2>} />
        </Routes>
      </main>
    </div>
  );
}