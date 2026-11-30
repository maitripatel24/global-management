"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { notifyUser, notifyAdmins } from "@/lib/notify";
import { myTasksWhere } from "@/lib/taskAccess";

export type TaskFormState = { error?: string; success?: boolean } | undefined;

const MAX_ATTACHMENT_SIZE = 5 * 1024 * 1024; // 5MB per file
const MAX_ATTACHMENTS = 5;
// Vercel rejects requests over about 4.5MB, so an upload has to stay under that.
const MAX_SELF_UPLOAD_TOTAL = 4 * 1024 * 1024;

export async function createTask(_prevState: TaskFormState, formData: FormData) {
  const admin = await requireUser("ADMIN");

  const title = (formData.get("title") as string)?.trim();
  const description = (formData.get("description") as string)?.trim();
  const assignedToId = (formData.get("assignedToId") as string) || null;
  const priority = formData.get("priority") as "LOW" | "MEDIUM" | "HIGH";
  const dueDateRaw = formData.get("dueDate") as string;
  const companyId = (formData.get("companyId") as string) || null;
  const files = formData.getAll("attachments").filter((f): f is File => f instanceof File && f.size > 0);

  if (!title || !description) {
    return { error: "Title and description are required." };
  }
  if (files.length > MAX_ATTACHMENTS) {
    return { error: `You can attach at most ${MAX_ATTACHMENTS} files.` };
  }
  const tooBig = files.find((f) => f.size > MAX_ATTACHMENT_SIZE);
  if (tooBig) {
    return { error: `"${tooBig.name}" is too large. Max size is 5MB per file.` };
  }

  const task = await prisma.task.create({
    data: {
      title,
      description,
      assignedToId,
      assignedById: admin.id,
      priority: priority || "MEDIUM",
      dueDate: dueDateRaw ? new Date(dueDateRaw) : null,
      companyId,
    },
  });

  if (files.length > 0) {
    await prisma.taskAttachment.createMany({
      data: await Promise.all(
        files.map(async (file) => ({
          taskId: task.id,
          fileName: file.name,
          mimeType: file.type || "application/octet-stream",
          size: file.size,
          data: Buffer.from(await file.arrayBuffer()),
        })),
      ),
    });
  }

  if (assignedToId) {
    await notifyUser(assignedToId, `New task assigned: "${title}"`, `/employee/tasks/${task.id}`);
  }

  revalidatePath("/admin/tasks");
  revalidatePath("/employee");
  if (companyId) revalidatePath(`/admin/companies/${companyId}`);

  return { success: true };
}

// Keeps only real, active employees (never trust ids sent by the browser).
async function activeEmployeeIds(ids: string[], excludeId: string | null) {
  if (ids.length === 0) return [];
  const users = await prisma.user.findMany({
    where: { id: { in: ids.filter((id) => id !== excludeId) }, role: "EMPLOYEE", active: true },
    select: { id: true },
  });
  return users.map((u) => u.id);
}

export async function createSelfTask(_prevState: TaskFormState, formData: FormData) {
  const employee = await requireUser("EMPLOYEE");

  const title = (formData.get("title") as string)?.trim();
  const description = (formData.get("description") as string)?.trim();
  const priority = formData.get("priority") as "LOW" | "MEDIUM" | "HIGH";
  const dueDateRaw = formData.get("dueDate") as string;
  const companyId = (formData.get("companyId") as string) || null;
  const startDateRaw = formData.get("startDate") as string;
  const discussedWith = (formData.get("discussedWith") as string)?.trim() || null;
  const hoursRaw = (formData.get("estimatedHours") as string)?.trim();
  const estimatedHours = hoursRaw ? Number(hoursRaw) : null;
  const files = formData.getAll("attachments").filter((f): f is File => f instanceof File && f.size > 0);
  const memberIds = await activeEmployeeIds(formData.getAll("memberIds") as string[], employee.id);

  if (!title || !description) {
    return { error: "Title and description are required." };
  }
  if (discussedWith && discussedWith.length > 200) {
    return { error: "The 'Discussed with' text is too long." };
  }
  if (estimatedHours !== null && !(estimatedHours > 0 && estimatedHours <= 1000)) {
    return { error: "Hours to complete must be between 0 and 1000." };
  }
  if (startDateRaw && dueDateRaw && dueDateRaw < startDateRaw) {
    return { error: "Due date cannot be before the start date." };
  }
  if (files.length > MAX_ATTACHMENTS) {
    return { error: `You can attach at most ${MAX_ATTACHMENTS} files.` };
  }
  if (files.reduce((sum, f) => sum + f.size, 0) > MAX_SELF_UPLOAD_TOTAL) {
    return { error: "Attachments are too large. Keep them under 4MB in total." };
  }

  const task = await prisma.task.create({
    data: {
      startDate: startDateRaw ? new Date(startDateRaw) : null,
      discussedWith,
      estimatedHours,
      members: { create: memberIds.map((userId) => ({ userId })) },
      attachments: {
        create: await Promise.all(
          files.map(async (file) => ({
            fileName: file.name,
            mimeType: file.type || "application/octet-stream",
            size: file.size,
            data: Buffer.from(await file.arrayBuffer()),
          })),
        ),
      },
      title,
      description,
      assignedToId: employee.id,
      assignedById: employee.id,
      priority: priority || "MEDIUM",
      dueDate: dueDateRaw ? new Date(dueDateRaw) : null,
      companyId,
    },
  });

  await notifyAdmins(`${employee.name} created a task for themselves: "${title}"`, `/admin/tasks/${task.id}`);
  await Promise.all(
    memberIds.map((id) => notifyUser(id, `${employee.name} added you to a task: "${title}"`, `/employee/tasks/${task.id}`)),
  );

  revalidatePath("/admin/tasks");
  revalidatePath("/employee");
  revalidatePath("/employee/tasks");
  if (companyId) {
    revalidatePath(`/admin/companies/${companyId}`);
    revalidatePath(`/employee/companies/${companyId}`);
  }

  return { success: true };
}

export async function updateTask(_prevState: TaskFormState, formData: FormData) {
  await requireUser("ADMIN");

  const taskId = formData.get("taskId") as string;
  const title = (formData.get("title") as string)?.trim();
  const description = (formData.get("description") as string)?.trim();
  const assignedToId = (formData.get("assignedToId") as string) || null;
  const priority = formData.get("priority") as "LOW" | "MEDIUM" | "HIGH";
  const dueDateRaw = formData.get("dueDate") as string;
  const companyId = (formData.get("companyId") as string) || null;

  if (!taskId || !title || !description) {
    return { error: "Title and description are required." };
  }

  const existing = await prisma.task.findUnique({ where: { id: taskId } });
  if (!existing) {
    return { error: "Task not found." };
  }

  const newDueDate = dueDateRaw ? new Date(dueDateRaw) : null;
  const dueDateChanged = newDueDate?.getTime() !== existing.dueDate?.getTime();

  const task = await prisma.task.update({
    where: { id: taskId },
    data: {
      title,
      description,
      assignedToId,
      priority: priority || "MEDIUM",
      dueDate: newDueDate,
      companyId,
      ...(dueDateChanged ? { dueReminderSent: false } : {}),
    },
  });

  if (assignedToId && assignedToId !== existing.assignedToId) {
    await notifyUser(assignedToId, `You were assigned: "${title}"`, `/employee/tasks/${task.id}`);
  }

  revalidatePath("/admin/tasks");
  revalidatePath(`/admin/tasks/${taskId}`);
  revalidatePath("/employee/tasks");
  revalidatePath(`/employee/tasks/${taskId}`);
  if (existing.companyId) revalidatePath(`/admin/companies/${existing.companyId}`);
  if (companyId && companyId !== existing.companyId) revalidatePath(`/admin/companies/${companyId}`);

  redirect(companyId ? `/admin/companies/${companyId}` : "/admin");
}

export async function updateTaskStatus(taskId: string, status: "IN_PROGRESS" | "DONE") {
  const employee = await requireUser("EMPLOYEE");

  const task = await prisma.task.findFirst({ where: { id: taskId, ...myTasksWhere(employee.id) } });
  if (!task) {
    throw new Error("Not authorized to update this task.");
  }

  await prisma.task.update({ where: { id: taskId }, data: { status } });

  if (status === "DONE") {
    await notifyAdmins(`${employee.name} marked "${task.title}" as done`, `/admin/tasks/${task.id}`);
  }

  revalidatePath("/employee/tasks");
  revalidatePath(`/employee/tasks/${taskId}`);
  revalidatePath("/admin/tasks");
}

export async function reviewTask(
  taskId: string,
  data: { comment: string; rating: number },
) {
  await requireUser("ADMIN");

  const task = await prisma.task.update({
    where: { id: taskId },
    data: {
      status: "REVIEWED",
      reviewComment: data.comment,
      rating: data.rating,
      reviewedAt: new Date(),
    },
  });

  const members = await prisma.taskMember.findMany({ where: { taskId }, select: { userId: true } });
  const people = [...(task.assignedToId ? [task.assignedToId] : []), ...members.map((m) => m.userId)];
  await Promise.all(
    people.map((id) => notifyUser(id, `Your task "${task.title}" has been reviewed`, `/employee/tasks/${task.id}`)),
  );

  revalidatePath("/admin/tasks");
  revalidatePath(`/admin/tasks/${taskId}`);
  revalidatePath("/employee/tasks");
}

// Sets who else works on a task. Allowed for admins and the person it is assigned to.
export async function setTaskMembers(taskId: string, ids: string[]): Promise<{ error?: string }> {
  const user = await requireUser();

  const task = await prisma.task.findUnique({ where: { id: taskId }, include: { members: true } });
  if (!task || (user.role !== "ADMIN" && task.assignedToId !== user.id)) {
    return { error: "You can't change the members of this task." };
  }

  const memberIds = await activeEmployeeIds(ids, task.assignedToId);
  const added = memberIds.filter((id) => !task.members.some((m) => m.userId === id));

  await prisma.$transaction([
    prisma.taskMember.deleteMany({ where: { taskId, userId: { notIn: memberIds } } }),
    prisma.taskMember.createMany({ data: added.map((userId) => ({ taskId, userId })), skipDuplicates: true }),
  ]);
  await Promise.all(
    added.map((id) => notifyUser(id, `${user.name} added you to a task: "${task.title}"`, `/employee/tasks/${taskId}`)),
  );

  revalidatePath(`/admin/tasks/${taskId}`);
  revalidatePath(`/employee/tasks/${taskId}`);
  revalidatePath("/employee/tasks");
  return {};
}
