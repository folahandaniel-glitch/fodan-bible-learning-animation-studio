import "server-only";
import { and, desc, eq, isNull } from "drizzle-orm";
import { getDb, schema } from "../db";
import { audit, type Actor } from "../audit";
import { friendlyCode, sha256 } from "../crypto";

/** Printing is paid for: the ministry gives a code, and each code works once. */
const hash = (code: string) => sha256(`print:${code.toUpperCase().replace(/[^A-Z0-9]/g, "")}`);

export async function createDownloadCodes(actor: Actor, quantity: number, note: string): Promise<string[]> {
  const count = Math.min(100, Math.max(1, Math.trunc(quantity) || 1));
  const codes = Array.from({ length: count }, () => friendlyCode(2, 4));
  const db = await getDb();
  await db.insert(schema.downloadCodes).values(codes.map((c) => ({ codeHash: hash(c), hint: c.slice(-4), note: note.trim().slice(0, 200), createdBy: actor.id })));
  await audit(actor, "download_codes.created", { type: "download_code" }, { count });
  return codes;
}

/** Spends the code. The single UPDATE means it can never be used twice. */
export async function useDownloadCode(code: string, item: string): Promise<boolean> {
  const db = await getDb();
  const rows = await db.update(schema.downloadCodes).set({ usedAt: new Date(), usedItem: item.slice(0, 120) })
    .where(and(eq(schema.downloadCodes.codeHash, hash(code)), isNull(schema.downloadCodes.usedAt))).returning({ id: schema.downloadCodes.id });
  return rows.length === 1;
}

export async function listDownloadCodes() {
  const db = await getDb();
  return db.select().from(schema.downloadCodes).orderBy(desc(schema.downloadCodes.createdAt)).limit(300);
}
