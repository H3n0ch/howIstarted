import { LoginForm } from "./LoginForm";

export default function AdminLoginPage() {
  return (
    <div className="mx-auto max-w-sm py-16">
      <p className="label text-purple-600">Admin</p>
      <h1 className="mt-3 text-3xl font-extrabold">Log in</h1>
      <LoginForm />
    </div>
  );
}
