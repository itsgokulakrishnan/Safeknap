import "server-only";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { phoneNumber } from "better-auth/plugins";
import * as schema from "@/db/schema";
import { getDatabase, isDatabaseConfigured } from "@/db";

function isEmailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.AUTH_EMAIL_FROM);
}

function isGoogleConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

function isSmsConfigured() {
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_MESSAGING_SERVICE_SID,
  );
}

export function getAuthCapabilities() {
  const secret = process.env.BETTER_AUTH_SECRET;
  const ready =
    isDatabaseConfigured() &&
    Boolean(secret && secret.length >= 32) &&
    Boolean(process.env.BETTER_AUTH_URL);
  return {
    ready,
    email: ready && isEmailConfigured(),
    google: ready && isGoogleConfigured(),
    phone: ready && isSmsConfigured(),
  };
}

async function sendVerificationEmail(to: string, url: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.AUTH_EMAIL_FROM;
  if (!apiKey || !from) {
    throw new Error("Email verification is not configured.");
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to,
      subject: "Verify your Safeknap email",
      text: `Verify your email address to continue: ${url}`,
      html: `<p>Verify your email address to continue.</p><p><a href="${url.replaceAll("&", "&amp;").replaceAll('"', "&quot;")}">Verify email</a></p>`,
    }),
  });

  if (!response.ok) {
    throw new Error("The verification email provider rejected the request.");
  }
}

async function sendPhoneOtp(phone: string, code: string) {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const messagingServiceSid = process.env.TWILIO_MESSAGING_SERVICE_SID;
  if (!accountSid || !authToken || !messagingServiceSid) {
    throw new Error("Mobile sign-in is not configured.");
  }

  const body = new URLSearchParams({
    To: phone,
    MessagingServiceSid: messagingServiceSid,
    Body: `Your Safeknap verification code is ${code}. It expires shortly. Do not share this code.`,
  });
  const credentials = Buffer.from(`${accountSid}:${authToken}`).toString("base64");
  const response = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${credentials}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
    },
  );

  if (!response.ok) {
    throw new Error("The SMS provider rejected the verification request.");
  }
}

export function getAuth() {
  const secret = process.env.BETTER_AUTH_SECRET;
  const baseURL = process.env.BETTER_AUTH_URL;
  if (!secret || secret.length < 32 || !baseURL || !isDatabaseConfigured()) {
    throw new Error(
      "Set DATABASE_URL, a 32-character BETTER_AUTH_SECRET, and BETTER_AUTH_URL to enable authentication.",
    );
  }

  const emailEnabled = isEmailConfigured();
  const googleEnabled = isGoogleConfigured();
  const managementOrigin = process.env.MANAGEMENT_APP_ORIGIN?.trim().replace(/\/+$/, "");

  return betterAuth({
    appName: "Safeknap",
    baseURL,
    secret,
    trustedOrigins: [baseURL, ...(managementOrigin ? [managementOrigin] : [])],
    database: drizzleAdapter(getDatabase(), {
      provider: "pg",
      schema,
    }),
    emailAndPassword: {
      enabled: emailEnabled,
      requireEmailVerification: emailEnabled,
    },
    ...(emailEnabled
      ? {
          emailVerification: {
            sendVerificationEmail: async ({ user: authUser, url }) => {
              await sendVerificationEmail(authUser.email, url);
            },
          },
        }
      : {}),
    socialProviders: googleEnabled
      ? {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
          },
        }
      : {},
    plugins: [
      phoneNumber({
        sendOTP: async ({ phoneNumber: phone, code }) => {
          await sendPhoneOtp(phone, code);
        },
        signUpOnVerification: {
          getTempEmail: (phone) => `${phone.replace(/\D/g, "")}@phone.oora.invalid`,
          getTempName: (phone) => phone,
        },
      }),
      nextCookies(),
    ],
  });
}
