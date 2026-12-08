import { LoginForm } from "./LoginForm";

export default function LoginPage() {
  return (
    <div className="min-h-screen grid place-items-center p-4">
      <div className="card p-6 w-full max-w-sm">
        <h1 className="text-xl font-bold mb-1">📡 Analyst Radar</h1>
        <p className="text-muted mb-4">Sign in to your job discovery dashboard.</p>
        <LoginForm />
      </div>
    </div>
  );
}
