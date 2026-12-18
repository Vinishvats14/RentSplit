import { useState, useContext, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { registerUser, sendRegistrationOtp } from "../api";
import { AuthContext } from "../context/AuthContext";
import AuthShell from "../components/AuthShell";

export default function Register() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [otpMessage, setOtpMessage] = useState("");
  const [resendCountdown, setResendCountdown] = useState(0);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    if (resendCountdown <= 0) return undefined;
    const timer = window.setTimeout(() => setResendCountdown((remaining) => remaining - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [resendCountdown]);

  const requestOtp = async () => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
      setError("Enter a valid email address before requesting a code.");
      return;
    }
    if (otpSending || resendCountdown > 0) return;

    setError("");
    setOtpMessage("");
    setOtpSending(true);
    try {
      const response = await sendRegistrationOtp(normalizedEmail);
      setEmail(normalizedEmail);
      setOtp("");
      setOtpSent(true);
      setOtpMessage(response.message || "OTP bhej diya gaya hai. Apna email check karein.");
      setResendCountdown(60);
    } catch (requestError) {
      const retryAfter = Number(requestError.response?.data?.retryAfter || 0);
      if (retryAfter > 0) setResendCountdown(retryAfter);
      setError(requestError.response?.data?.message || "Could not send the verification code. Please try again.");
    } finally {
      setOtpSending(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!/^\d{10}$/.test(phone)) {
      setError("Phone number must contain exactly 10 digits.");
      return;
    }
    if (!otpSent) {
      setError("Verify your email before creating an account.");
      return;
    }
    if (!/^\d{6}$/.test(otp)) {
      setError("Enter the 6-digit code sent to your email.");
      return;
    }
    setSubmitting(true);
    try {
      await registerUser({ name, phone, email: email.trim().toLowerCase(), password, otp });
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
          <input id="register-phone" type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={10} pattern="[0-9]{10}" placeholder="10-digit phone number" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))} required />
          <p className="mt-1 text-xs text-gray-500">{phone.length}/10 digits</p>
        </div>
        <div>
          <label htmlFor="register-email" className="mb-2 block text-sm font-medium text-gray-800">Email address</label>
          <input id="register-email" type="email" autoComplete="email" value={email} onBlur={(e) => {
            if (e.relatedTarget?.id !== "send-register-otp" && !otpSent) requestOtp();
          }} onChange={(e) => {
            setEmail(e.target.value);
            setOtp("");
            setOtpSent(false);
            setOtpMessage("");
            setResendCountdown(0);
          }} required />
          {!otpSent && (
            <button id="send-register-otp" type="button" onClick={requestOtp} disabled={otpSending} className="mt-2 text-sm font-semibold text-emerald-800 underline-offset-4 hover:underline disabled:opacity-60">
              {otpSending ? "Sending code..." : "Send verification code"}
            </button>
          )}
        </div>
        {otpSent && (
          <div>
            <label htmlFor="register-otp" className="mb-2 block text-sm font-medium text-gray-800">Email verification code</label>
            <input id="register-otp" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" placeholder="Enter 6-digit code" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} required />
            {otpMessage && <p role="status" className="mt-2 text-sm text-emerald-800">{otpMessage}</p>}
            <button type="button" onClick={requestOtp} disabled={otpSending || resendCountdown > 0} className="mt-2 text-sm font-semibold text-emerald-800 underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:opacity-50">
              {otpSending ? "Sending code..." : resendCountdown > 0 ? `Resend code in ${resendCountdown}s` : "Resend code"}
            </button>
          </div>
        )}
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
