import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

// A task belongs on someone's list if it is assigned to them or they were added to it.
export function myTasksWhere(userId: string): Prisma.TaskWhereInput {
  return { OR: [{ assignedToId: userId }, { members: { some: { userId } } }] };
}

// Other active employees who can be added to a task.
export function getColleagues(userId: string | null) {
  return prisma.user.findMany({
    where: { role: "EMPLOYEE", active: true, ...(userId ? { id: { not: userId } } : {}) },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
}
