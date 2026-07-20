import { BrowserRouter, Navigate, Route, Routes, Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import Login from "./pages/Login";
import Landing from "./pages/Landing";
import Signup from "./pages/Signup";
import Onboarding from "./pages/Onboarding";
import Dashboard from "./pages/Dashboard";
import ProjectNew from "./pages/ProjectNew";
import ProjectArchitecture from "./pages/ProjectArchitecture";
import TaskBoard from "./pages/TaskBoard";
import PitchDeck from "./pages/PitchDeck";
import SetupPage from "./pages/SetupPage";
import { useAuth } from "./hooks/useAuth";
import { Button } from "./components/ui/Button";


const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isLoading, isAuthenticated } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-text-primary">
        <p className="text-sm text-text-muted">Loading user profile...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

function DashboardRoute() {
  const { user } = useAuth();
  if (user && (!user.profile || !user.skills || user.skills.length === 0)) {
    return <Navigate to="/onboarding" replace />;
  }
  return <Dashboard />;
}

function RootRoute() {
  return <Landing />;
}

function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  if (!user) return null;

  const navItems = [
    { name: "My Profile", path: "/dashboard" },
    { name: "Project Workspace", path: "/project/architecture" },
    { name: "Task Board", path: "/tasks" },
    { name: "Pitch", path: "/pitch" },
  ];

  return (
    <div className="min-h-screen bg-background text-text-primary">
      <nav className="border-b border-border bg-surface px-6 py-3 shadow-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-6">
            <Link to="/" className="font-heading text-lg font-bold tracking-tight text-primary">
                TeamForge <span className="text-accent">AI</span>
            </Link>
            {/* Desktop Nav */}
            <div className="hidden sm:flex items-center gap-1.5">
              {navItems.map((item) => {
                const isActive = location.pathname === item.path || (item.path === "/project/architecture" && location.pathname === "/project/new");
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      isActive
                        ? "bg-primary/10 text-primary"
                        : "text-text-muted hover:text-text-primary"
                    }`}
                  >
                    {item.name}
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-xs font-semibold text-text-primary">
                {user.full_name}
              </p>
              <p className="text-[10px] text-text-muted">{user.email}</p>
            </div>
            <Button onClick={handleLogout} variant="secondary">
              Sign Out
            </Button>
          </div>
        </div>

        {/* Mobile Nav */}
        <div className="sm:hidden flex items-center justify-around mt-3 pt-3 border-t border-border/50">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path || (item.path === "/project/architecture" && location.pathname === "/project/new");
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-text-muted hover:text-text-primary"
                }`}
              >
                {item.name}
              </Link>
            );
          })}
        </div>
      </nav>

      <main className="pb-12">
        <Outlet />
      </main>
    </div>
  );
}

function AppContent() {
  return (
    <Routes>
      <Route path="/" element={<RootRoute />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route
        path="/onboarding"
        element={
          <ProtectedRoute>
            <Onboarding />
          </ProtectedRoute>
        }
      />
      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<DashboardRoute />} />
        <Route path="/project/new" element={<ProjectNew />} />
        <Route path="/project/architecture" element={<ProjectArchitecture />} />
        <Route path="/tasks" element={<TaskBoard />} />
        <Route path="/pitch" element={<PitchDeck />} />
      </Route>
      <Route path="/setup" element={<SetupPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}


function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
