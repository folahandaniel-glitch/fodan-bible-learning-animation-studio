import { beforeAll, expect, it } from "vitest";
process.env.FBL_DB_MEMORY = "1";
(process.env as Record<string, string>).NODE_ENV = "test";
import { getDb } from "@/server/db";
import { createDownloadCodes, listDownloadCodes, useDownloadCode } from "@/server/services/download-codes";

beforeAll(async () => { await getDb(); });

it("makes codes that each work exactly once, and never stores the code itself", async () => {
  const [code] = await createDownloadCodes({ id: null, label: "test" }, 1, "Grace Chapel");
  expect(await useDownloadCode("WRONG-CODE", "lesson:a")).toBe(false);
  expect(await useDownloadCode(code.toLowerCase(), "lesson:a")).toBe(true);
  expect(await useDownloadCode(code, "lesson:a")).toBe(false);
  const [row] = await listDownloadCodes();
  expect(row.usedItem).toBe("lesson:a");
  expect(JSON.stringify(row)).not.toContain(code);
});
