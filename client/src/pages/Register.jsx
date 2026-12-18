import { useState, useContext } from "react";
import { useNavigate, Link } from "react-router-dom";
import { registerUser } from "../api";
import { AuthContext } from "../context/AuthContext";
import AuthShell from "../components/AuthShell";

export default function Register() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await registerUser({ name, phone, email, password });
      await login();
      navigate("/");
    } catch (registrationError) {
      setError(registrationError.response?.data?.message || "Registration failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-800">Get started</p>
        <h2 className="mt-3 text-3xl font-semibold tracking-normal text-gray-950">Create your account</h2>
        <p className="mt-2 text-sm text-gray-600">A few details, then your household is ready.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="register-name" className="mb-2 block text-sm font-medium text-gray-800">Full name</label>
          <input id="register-name" type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <div>
          <label htmlFor="register-phone" className="mb-2 block text-sm font-medium text-gray-800">Phone number</label>
          <input id="register-phone" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required />
        </div>
        <div>
          <label htmlFor="register-email" className="mb-2 block text-sm font-medium text-gray-800">Email address</label>
          <input id="register-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div>
          <label htmlFor="register-password" className="mb-2 block text-sm font-medium text-gray-800">Password</label>
          <input id="register-password" type="password" autoComplete="new-password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-md bg-[#173f36] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#24594d] disabled:cursor-wait disabled:opacity-60"
        >
          {submitting ? "Creating account..." : "Create account"}
        </button>
        <p className="pt-2 text-center text-sm text-gray-600">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-emerald-800 underline-offset-4 hover:underline">Sign in</Link>
        </p>
      </form>
    </AuthShell>
  );
}
