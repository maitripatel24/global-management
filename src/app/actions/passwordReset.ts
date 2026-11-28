"use server";

import { randomInt } from "node:crypto";
import bcrypt from "bcryptjs";
import { after } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendMail } from "@/lib/mailer";

export type RequestCodeState = { error?: string; email?: string } | undefined;
export type VerifyState = { error?: string; code?: string } | undefined;
export type ResetState = { error?: string; success?: boolean } | undefined;

const CODE_MINUTES = 10;
const MAX_ATTEMPTS = 5;
const RESEND_SECONDS = 60;
const MAX_CODES_PER_HOUR = 5;

const BAD_CODE = "That code is wrong or has expired. Check the email, or ask for a new code.";
const NO_CONNECTION = "Couldn't connect to the server. Please try again in a few seconds.";

// Creates a code and emails it, unless the account can't use one or has asked
// too often. Each write is conditional, so parallel requests can't send extras.
async function issueCode(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user?.active) return;

  const now = new Date();
  const existing = await prisma.passwordReset.findUnique({ where: { userId: user.id } });
  if (existing && now.getTime() - existing.sentAt.getTime() < RESEND_SECONDS * 1000) return;

  const sameHour = !!existing && now.getTime() - existing.windowStart.getTime() < 60 * 60 * 1000;
  if (sameHour && existing.sendCount >= MAX_CODES_PER_HOUR) return;

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const data = {
    codeHash: await bcrypt.hash(code, 10),
    expiresAt: new Date(now.getTime() + CODE_MINUTES * 60 * 1000),
    attempts: 0,
    sentAt: now,
    windowStart: sameHour ? existing.windowStart : now,
    sendCount: sameHour ? existing.sendCount + 1 : 1,
  };

  if (existing) {
    const { count } = await prisma.passwordReset.updateMany({
      where: { userId: user.id, sentAt: existing.sentAt },
      data,
    });
    if (count === 0) return;
  } else {
    try {
      await prisma.passwordReset.create({ data: { userId: user.id, ...data } });
    } catch {
      return;
    }
  }

  await sendMail(
    user.email,
    `${code} is your Office Manager password code`,
    `Hi ${user.name},\n\nYour code to set a new password is: ${code}\n\n` +
      `It works for ${CODE_MINUTES} minutes. If you didn't ask for this, ignore this email; your password has not changed.\n`,
  );
}

// Step 1. The reply is the same whether or not the account exists, and the work
// happens after the reply, so it can't be used to find out who is registered.
export async function requestResetCode(_prevState: RequestCodeState, formData: FormData): Promise<RequestCodeState> {
  const email = (formData.get("email") as string)?.trim().toLowerCase();
  if (!email || email.length > 200 || !email.includes("@")) {
    return { error: "Enter the email address you signed up with." };
  }
  if (!process.env.SMTP_HOST) {
    return { error: "Password reset by email isn't set up yet. Please contact your admin." };
  }

  // Hidden honeypot field: real people never see or fill it, simple bots do.
  if (!(formData.get("website") as string)?.trim()) {
    after(() => issueCode(email));
  }

  return { email };
}

// Returns the account if the code is right. Wrong guesses are limited; a right
// one gives the attempt back, so checking again on the next screen still works.
async function checkCode(email: string, code: string) {
  const user = email ? await prisma.user.findUnique({ where: { email } }) : null;
  if (!user?.active) return null;

  // Count the attempt before checking it, so guesses can't be run in parallel.
  const { count } = await prisma.passwordReset.updateMany({
    where: { userId: user.id, expiresAt: { gt: new Date() }, attempts: { lt: MAX_ATTEMPTS } },
    data: { attempts: { increment: 1 } },
  });
  if (count === 0) return null;

  const record = await prisma.passwordReset.findUnique({ where: { userId: user.id } });
  if (!record || !(await bcrypt.compare(code, record.codeHash))) return null;

  await prisma.passwordReset.updateMany({
    where: { userId: user.id, codeHash: record.codeHash },
    data: { attempts: { decrement: 1 } },
  });
  return user;
}

function readCode(formData: FormData) {
  return {
    email: (formData.get("email") as string)?.trim().toLowerCase(),
    code: (formData.get("code") as string)?.replace(/\s/g, "") ?? "",
  };
}

// Step 2. Checks the emailed code before showing the new password screen.
export async function verifyResetCode(_prevState: VerifyState, formData: FormData): Promise<VerifyState> {
  const { email, code } = readCode(formData);
  if (!/^\d{6}$/.test(code)) return { error: "Enter the 6-digit code from the email." };

  try {
    const user = await checkCode(email, code);
    if (!user) return { error: BAD_CODE };

    // Give a full window to choose the new password.
    await prisma.passwordReset.updateMany({
      where: { userId: user.id },
      data: { expiresAt: new Date(Date.now() + CODE_MINUTES * 60 * 1000) },
    });
  } catch {
    return { error: NO_CONNECTION };
  }

  return { code };
}

// Step 3. Checks the code again (the screen order can't be trusted) and sets
// the new password.
export async function resetPasswordWithCode(_prevState: ResetState, formData: FormData): Promise<ResetState> {
  const { email, code } = readCode(formData);
  const password = formData.get("newPassword") as string;
  const confirm = formData.get("confirmPassword") as string;

  if (!password || password.length < 8) return { error: "New password must be at least 8 characters." };
  if (password !== confirm) return { error: "The passwords do not match." };

  try {
    const user = /^\d{6}$/.test(code) ? await checkCode(email, code) : null;
    if (!user) return { error: BAD_CODE };

    // The code is single use.
    await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(password, 10) } }),
      prisma.passwordReset.deleteMany({ where: { userId: user.id } }),
    ]);
  } catch {
    return { error: NO_CONNECTION };
  }

  return { success: true };
}
