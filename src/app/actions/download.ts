"use server";
import { revalidatePath } from "next/cache";
import { actorOf, optionalUser, requireAdmin } from "@/server/guards";
import { createDownloadCodes, useDownloadCode } from "@/server/services/download-codes";
import { rateLimit } from "@/server/rate-limit";
import type { ActionResult } from "@/components/forms";

export async function redeemPrintCodeAction(code: string, item: string): Promise<{ ok: boolean; error?: string }> {
  const who = await actorOf(await optionalUser());
  if (!(await rateLimit(`print-code:${who.id ?? who.ip ?? "visitor"}`, 8, 600))) return { ok: false, error: "Too many tries. Please wait ten minutes." };
  const used = await useDownloadCode(String(code).slice(0, 40), String(item));
  return used ? { ok: true } : { ok: false, error: "That code is not valid, or it has already been used." };
}

export async function createPrintCodesAction(_: ActionResult, form: FormData): Promise<ActionResult> {
  const user = await requireAdmin("keys.manage");
  const codes = await createDownloadCodes(await actorOf(user), Number(form.get("quantity")) || 1, String(form.get("note") ?? ""));
  revalidatePath("/admin/print-codes");
  return { ok: true, message: `Copy these now, they are shown only once: ${codes.join("   ")}` };
}
