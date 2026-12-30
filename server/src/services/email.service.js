import axios from "axios";
import ApiError from "../utils/ApiError.js";

const sendRegistrationOtp = async (email, otp) => {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL;

  if (!apiKey || !senderEmail) {
    throw new ApiError(503, "Email service is not configured");
  }

  try {
    await axios.post(
      "https://api.brevo.com/v3/smtp/email",
      {
        sender: {
          name: "CodeArena",
          email: senderEmail,
        },

        to: [
          {
            email: email,
          },
        ],

        subject: "CodeArena - Email Verification",

        textContent: `
Welcome to CodeArena!

Your email verification OTP is:

${otp}

This OTP is valid for 10 minutes.

Please do not share this OTP with anyone.

If you did not request this OTP, ignore this email.

Team CodeArena
        `,
      },
      {
        headers: {
          "api-key": apiKey,
          "Content-Type": "application/json",
        },

        timeout: 10000,
        maxRedirects: 0,
      }
    );

    return true;
  } catch (error) {
    console.error(
      "Email delivery failed",
      error.response?.status || error.code
    );

    throw new ApiError(
      503,
      "Unable to send verification email. Please try again."
    );
  }
};

export default sendRegistrationOtp;
