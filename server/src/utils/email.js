export const sendVerificationEmail = async ({ email, otp }) => {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL;
  const senderName = process.env.BREVO_SENDER_NAME;

  if (!apiKey || !senderEmail || !senderName) {
    throw new Error("Brevo is not configured. Set BREVO_API_KEY, BREVO_SENDER_EMAIL, and BREVO_SENDER_NAME.");
  }

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "accept": "application/json",
      "api-key": apiKey,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      sender: { email: senderEmail, name: senderName },
      to: [{ email }],
      subject: "Verify your RentSplit email",
      textContent: `Your RentSplit verification code is ${otp}. It expires in 10 minutes. If you did not request this code, you can ignore this email.`,
      htmlContent: `<p>Your RentSplit verification code is:</p><p style="font-size:24px;font-weight:bold;letter-spacing:4px">${otp}</p><p>This code expires in 10 minutes. If you did not request it, you can ignore this email.</p>`,
    }),
  });

  if (!response.ok) {
    const responseText = await response.text();
    console.error("Brevo email request failed:", response.status, responseText);
    throw new Error("Could not send verification email. Check your Brevo sender settings and try again.");
  }
};