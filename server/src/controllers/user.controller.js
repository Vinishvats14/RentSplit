import User from "../models/User.js";
import EmailVerification from "../models/EmailVerification.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createHmac, randomInt, timingSafeEqual } from "crypto";
import { sendVerificationEmail } from "../utils/email.js";

const normalizeEmail = (email) => String(email || "").trim().toLowerCase();

const hashOtp = (email, otp) => {
  const secret = process.env.ACCESS_TOKEN_SECRET;
  if (!secret) throw new Error("ACCESS_TOKEN_SECRET is required to secure email verification codes.");
  return createHmac("sha256", secret).update(`${email}:${otp}`).digest("hex");
};

export const sendRegistrationOtp = async (req, res) => {
  const email = normalizeEmail(req.body.email);
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ success: false, message: "Enter a valid email address." });
  }

  try {
    const existingUser = await User.findOne({ email }).select("_id");
    if (existingUser) {
      return res.status(409).json({ success: false, message: "This email is already registered. Please sign in instead." });
    }

    const currentTime = new Date();
    const existingVerification = await EmailVerification.findOne({ email });
    const waitSeconds = existingVerification
      ? Math.ceil((60_000 - (currentTime.getTime() - existingVerification.lastSentAt.getTime())) / 1000)
      : 0;
    if (waitSeconds > 0) {
      return res.status(429).json({
        success: false,
        message: `Please wait ${waitSeconds} seconds before requesting another code.`,
        retryAfter: waitSeconds,
      });
    }

    const otp = String(randomInt(100000, 1000000));
    const otpHash = hashOtp(email, otp);
    await EmailVerification.findOneAndUpdate(
      { email },
      {
        $set: {
          otpHash,
          expiresAt: new Date(currentTime.getTime() + 10 * 60 * 1000),
          lastSentAt: currentTime,
          attempts: 0,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    try {
      await sendVerificationEmail({ email, otp });
    } catch (sendError) {
      await EmailVerification.deleteOne({ email, otpHash });
      console.error("Registration OTP delivery failed:", sendError.message);
      return res.status(503).json({ success: false, message: sendError.message });
    }

    return res.json({ success: true, message: "Verification code sent to your email. It expires in 10 minutes." });
  } catch (error) {
    console.error("Failed to send registration OTP:", error);
    return res.status(500).json({ success: false, message: "Could not send the verification code. Please try again." });
  }
};

// Helper to generate and set JWT cookie
const generateTokenAndSetCookie = (res, userId) => {
  const token = jwt.sign({ _id: userId }, process.env.ACCESS_TOKEN_SECRET, {
    expiresIn: process.env.ACCESS_TOKEN_EXPIRY || "1d",
  });

  res.cookie("accessToken", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production", // Only on HTTPS in production
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax", // ✅ None for cross-site (Vercel -> Render)
    maxAge: 24 * 60 * 60 * 1000, // 1 day
  });

  return token; // ✅ Return token so we can send it in JSON too
};

// ✅ Register User
export const registerUser = async (req, res) => {
  try {
    const { name, phone, password, otp } = req.body;
    const email = normalizeEmail(req.body.email);
    const normalizedPhone = String(phone || "").trim();

    if (!name?.trim() || !/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ success: false, message: "Enter your name and a valid email address." });
    }
    if (!/^\d{10}$/.test(normalizedPhone)) {
      return res.status(400).json({ success: false, message: "Phone number must contain exactly 10 digits." });
    }
    if (typeof password !== "string" || password.length < 8) {
      return res.status(400).json({ success: false, message: "Password must be at least 8 characters long." });
    }
    if (!/^\d{6}$/.test(String(otp || ""))) {
      return res.status(400).json({ success: false, message: "Enter the 6-digit email verification code." });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ success: false, message: "This email is already registered. Please sign in instead." });
    }

    const verification = await EmailVerification.findOne({ email });
    if (!verification || verification.expiresAt <= new Date()) {
      return res.status(400).json({ success: false, message: "Verification code is missing or expired. Request a new code." });
    }
    if (verification.attempts >= 5) {
      await EmailVerification.deleteOne({ _id: verification._id });
      return res.status(429).json({ success: false, message: "Too many incorrect codes. Request a new verification code." });
    }

    const expectedHash = Buffer.from(verification.otpHash, "hex");
    const submittedHash = Buffer.from(hashOtp(email, String(otp)), "hex");
    if (expectedHash.length !== submittedHash.length || !timingSafeEqual(expectedHash, submittedHash)) {
      verification.attempts += 1;
      if (verification.attempts >= 5) {
        await EmailVerification.deleteOne({ _id: verification._id });
        return res.status(429).json({ success: false, message: "Too many incorrect codes. Request a new verification code." });
      }
      await verification.save();
      return res.status(400).json({ success: false, message: "Incorrect verification code. Please check your email and try again." });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create new user
    const newUser = await User.create({
      name,
      phone: normalizedPhone,
      email,
      password: hashedPassword,
    });

    await EmailVerification.deleteOne({ _id: verification._id });

    // Generate JWT and set cookie
    const token = generateTokenAndSetCookie(res, newUser._id);

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      token, // ✅ Send token in response
      user: {
        _id: newUser._id,
        name: newUser.name,
        phone: newUser.phone,
        email: newUser.email,
      },
    });
  } catch (err) {
    console.error("Error registering user:", err);
    if (err.code === 11000) {
      const field = Object.keys(err.keyPattern || {})[0];
      const message = field === "phone" ? "This phone number is already registered." : "This email is already registered. Please sign in instead.";
      return res.status(409).json({ success: false, message });
    }
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

// ✅ Login User
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check if user exists
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ success: false, message: "Invalid email or password" });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: "Invalid email or password" });
    }

    // Generate JWT and set cookie
    const token = generateTokenAndSetCookie(res, user._id);

    res.status(200).json({
      success: true,
      message: "Login successful",
      token, // ✅ Send token in response
      user: {
        _id: user._id,
        name: user.name,
        phone: user.phone,
        email: user.email,
      },
    });
  } catch (err) {
    console.error("Error logging in:", err);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

// ✅ Logout User (clear cookie)
export const logoutUser = (req, res) => {
  res.clearCookie("accessToken", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  });
  res.status(200).json({ success: true, message: "Logged out successfully" });
};
