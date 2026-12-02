"use server";
import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth";
import { updateAttempt } from "@/lib/db";

export async function saveReview(id: string, fd: FormData) {
  await requireSession("admin");
  await updateAttempt(id, {
    grade: String(fd.get("grade") ?? ""),
    remark: String(fd.get("remark") ?? "").slice(0, 2000),
  });
  revalidatePath(`/admin/attempts/${id}`);
  revalidatePath("/admin");
}
