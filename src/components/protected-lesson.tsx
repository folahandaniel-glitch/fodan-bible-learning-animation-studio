"use client";
import { useEffect, useState, type ReactNode } from "react";
import { redeemPrintCodeAction } from "@/app/actions/download";

/**
 * A lesson or story as a reading page. Copy and print commands are switched off; printing or saving asks for a code
 * that works once. (This discourages copying; no web page can make it impossible.)
 */
export function ProtectedLesson({ item, phone = "08067578112", children }: { item: string; phone?: string; children: ReactNode }) {
  const [ask, setAsk] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const typing = (e: Event) => e.target instanceof Element && !!e.target.closest("input, textarea, select, [contenteditable]");
    const stop = (e: Event) => { if (!typing(e)) e.preventDefault(); };
    const keys = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();
      if (key === "p" || key === "s") { e.preventDefault(); e.stopPropagation(); setAsk(true); return; }
      if (["c", "x", "a", "u"].includes(key) && !typing(e)) e.preventDefault();
    };
    const events = ["copy", "cut", "contextmenu", "dragstart"] as const;
    events.forEach((n) => document.addEventListener(n, stop, true));
    document.addEventListener("keydown", keys, true);
    document.body.classList.add("no-copy");
    document.body.dataset.printNotice = `This page is protected. To print it, contact the ministry on ${phone} for a code.`;
    return () => {
      events.forEach((n) => document.removeEventListener(n, stop, true));
      document.removeEventListener("keydown", keys, true);
      document.body.classList.remove("no-copy", "print-allowed");
      delete document.body.dataset.printNotice;
    };
  }, [phone]);

  const close = () => { setAsk(false); setCode(""); setMessage(""); };

  async function redeem(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const r = await redeemPrintCodeAction(code, item);
      if (!r.ok) { setMessage(r.error ?? "Something went wrong. Please try again."); return; }
      close();
      // printing is open for this one dialog only
      document.body.classList.add("print-allowed");
      const shut = () => document.body.classList.remove("print-allowed");
      window.addEventListener("afterprint", shut, { once: true });
      setTimeout(shut, 120_000);
      setTimeout(() => window.print(), 100);
    } catch {
      setMessage("No connection. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="no-print mb-3 flex justify-end"><button type="button" className="btn btn-ghost btn-sm" onClick={() => setAsk(true)}>Print or save</button></div>
      {ask && (
        <div className="code-veil no-print" role="dialog" aria-modal="true" aria-labelledby="code-title" onKeyDown={(e) => e.key === "Escape" && close()}>
          <form className="code-box" onSubmit={redeem}>
            <h2 id="code-title" className="text-xl font-bold">Print or save this page</h2>
            <p>Please contact the ministry on <a className="font-bold" href={`tel:${phone}`}>{phone}</a> to receive your print code.</p>
            <p className="text-sm font-bold">Your code works once only. If you cancel the print window, you will need a new code.</p>
            <label className="label" htmlFor="print-code">Print code</label>
            <input id="print-code" className="input uppercase tracking-widest" value={code} onChange={(e) => setCode(e.target.value)} placeholder="XXXX-XXXX" autoFocus autoComplete="off" required />
            {message && <p role="alert" className="text-sm font-semibold">{message}</p>}
            <div className="flex flex-wrap gap-2">
              <button className="btn btn-primary" disabled={busy}>{busy ? "Please wait…" : "Use code and print"}</button>
              <button type="button" className="btn btn-ghost" onClick={close}>Cancel</button>
            </div>
          </form>
        </div>
      )}
      <div className="protected-text">{children}</div>
    </>
  );
}
