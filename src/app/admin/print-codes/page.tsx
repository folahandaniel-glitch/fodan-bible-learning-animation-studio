import { requireAdmin } from "@/server/guards";
import { ActionForm, Field } from "@/components/forms";
import { createPrintCodesAction } from "@/app/actions/download";
import { listDownloadCodes } from "@/server/services/download-codes";
import { PageHeader } from "@/components/ui";

export const metadata = { title: "Print codes", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function PrintCodes() {
  await requireAdmin("keys.manage");
  const codes = await listDownloadCodes();
  return (
    <div className="space-y-6">
      <PageHeader title="Print codes" subtitle="Printing or saving a lesson or story needs a code from you. Each code works once." />
      <section className="card card-pad"><h2 className="mb-2 text-lg font-bold">Make codes</h2>
        <ActionForm action={createPrintCodesAction} submit="Make codes" submitClass="btn btn-gold"><div className="grid gap-3 md:grid-cols-3"><Field label="How many" name="quantity" type="number" defaultValue={1} required /><Field label="Who they are for" name="note" /></div></ActionForm></section>
      <div className="card overflow-x-auto"><table className="table"><thead><tr><th>S/N</th><th>Ends with</th><th>For</th><th>Made</th><th>Used</th></tr></thead><tbody>
        {codes.map((c, i) => <tr key={c.id}><td>{i + 1}</td><td className="font-mono">{c.hint}</td><td>{c.note}</td><td>{c.createdAt.toDateString()}</td><td>{c.usedAt ? c.usedAt.toDateString() : "Not yet"}</td></tr>)}
        {!codes.length && <tr><td colSpan={5} className="text-mist">No codes yet.</td></tr>}
      </tbody></table></div>
    </div>
  );
}
