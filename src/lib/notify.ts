import { prisma } from "@/lib/prisma";
import { sendMail } from "@/lib/mailer";

export async function notifyUser(userId: string, message: string, link?: string) {
  const [, user] = await Promise.all([
    prisma.notification.create({ data: { userId, message, link } }),
    prisma.user.findUnique({ where: { id: userId } }),
  ]);

  // Off by default: SMTP is configured for password-reset codes, and emailing
  // every in-app notification would flood inboxes and hit sending limits.
  if (user && process.env.NOTIFY_BY_EMAIL === "true") {
    void sendMail(user.email, "Office Manager notification", message);
  }
}

export async function notifyAdmins(message: string, link?: string) {
  const admins = await prisma.user.findMany({ where: { role: "ADMIN", active: true } });
  await Promise.all(admins.map((admin) => notifyUser(admin.id, message, link)));
}
