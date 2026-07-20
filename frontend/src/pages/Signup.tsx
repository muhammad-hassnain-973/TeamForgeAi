import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { Button } from "../components/ui/Button";
import { useAuth } from "../hooks/useAuth";

export default function Signup() {
  const { signup, isSigningUp } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    try {
      await signup({ full_name: fullName, email, password });
      navigate("/onboarding");
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to sign up. Email might already be registered.");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8 rounded-2xl border border-border bg-surface p-8 shadow-2xl">
        <div className="text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-primary">
            Join the Hackathon
          </p>
          <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-text-primary">
            Create your account
          </h2>
          <p className="mt-2 text-sm text-text-muted">
            Set up your profile and turn your project idea into a build plan
          </p>
        </div>

        {error && (
          <div className="rounded-lg border border-danger/20 bg-danger/10 p-3 text-center text-sm text-danger">
            {error}
          </div>
        )}

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div className="space-y-4 rounded-md">
            <div>
              <label htmlFor="full-name" className="block text-sm font-medium text-text-muted">
                Full Name
              </label>
              <input
                id="full-name"
                name="fullName"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-border bg-background px-3 py-2 text-text-primary placeholder-text-muted transition-colors focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary sm:text-sm"
                placeholder="Alex Mercer"
              />
            </div>
            <div>
              <label htmlFor="email-address" className="block text-sm font-medium text-text-muted">
                Email address
              </label>
              <input
                id="email-address"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-border bg-background px-3 py-2 text-text-primary placeholder-text-muted transition-colors focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary sm:text-sm"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-text-muted">
                Password (min 6 characters)
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-border bg-background px-3 py-2 text-text-primary placeholder-text-muted transition-colors focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary sm:text-sm"
                placeholder="••••••••"
              />
            </div>
          </div>

          <div>
            <Button type="submit" disabled={isSigningUp} variant="primary">
              {isSigningUp ? "Creating account..." : "Sign Up"}
            </Button>
          </div>
        </form>

        <p className="text-center text-sm text-text-muted">
          Already registered?{" "}
          <Link to="/login" className="font-semibold text-primary hover:text-primary-hover">
            Sign in instead
          </Link>
        </p>
      </div>
    </div>
  );
}
