"use client";

import { useEffect, useRef, useState } from "react";
import { Mail, MessageSquare, Send, Trash2, X, CheckCircle2 } from "lucide-react";

interface InquiryItem {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  vehicleModel?: string | null;
  subject?: string | null;
  message: string;
  status: string;
  createdAt: string;
}

export default function AdminInquiriesPage() {
  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<InquiryItem | null>(null);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);

  const loadInquiries = () => {
    setLoading(true);
    fetch("/api/admin/inquiries")
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setInquiries(d.inquiries || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadInquiries();
  }, []);

  const openReply = (item: InquiryItem) => {
    setSelected(item);
    setReplyText("");
    dialogRef.current?.showModal();
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !replyText.trim()) return;
    setSending(true);
    try {
      const res = await fetch("/api/admin/inquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: selected.id, replyMessage: replyText }),
      });
      const data = await res.json();
      if (data.success) {
        dialogRef.current?.close();
        setToast(`Email reply sent via Nodemailer to ${selected.email}.`);
        loadInquiries();
      }
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this inquiry?")) return;
    const res = await fetch(`/api/admin/inquiries?id=${id}`, { method: "DELETE" });
    const data = await res.json();
    if (data.success) loadInquiries();
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-[#b52e32]">
          Nodemailer Connected
        </p>
        <h1 className="text-2xl font-extrabold font-heading text-[#101418]">
          Customer Contact Inquiries
        </h1>
        <p className="text-xs text-zinc-500 mt-0.5">
          Read website support messages and reply directly via Gmail SMTP.
        </p>
      </div>

      {toast && (
        <div
          role="status"
          className="flex items-center justify-between rounded-2xl bg-[#101418] px-5 py-3.5 text-xs font-bold text-white"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 size={15} className="text-emerald-400" /> {toast}
          </span>
          <button type="button" onClick={() => setToast("")} className="text-zinc-400 hover:text-white">
            Dismiss
          </button>
        </div>
      )}

      <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs">
        {loading ? (
          <p className="py-12 text-center text-xs text-zinc-500">Loading inquiries...</p>
        ) : inquiries.length === 0 ? (
          <div className="py-12 text-center">
            <MessageSquare size={36} className="mx-auto text-zinc-300" />
            <p className="mt-2 text-xs text-zinc-500">No contact inquiries received yet.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {inquiries.map((inq) => (
              <article
                key={inq.id}
                className="rounded-2xl border border-zinc-200/80 bg-[#f8f9fa] p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm text-[#101418]">{inq.name}</span>
                    <span className="text-xs text-zinc-500">({inq.email})</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        inq.status === "REPLIED"
                          ? "bg-emerald-50 text-emerald-700"
                          : inq.status === "NEW"
                          ? "bg-[#b52e32] text-white"
                          : "bg-zinc-200 text-zinc-700"
                      }`}
                    >
                      {inq.status}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-zinc-700">
                    {inq.subject || "General Inquiry"}
                    {inq.vehicleModel ? ` · Vehicle: ${inq.vehicleModel}` : ""}
                    {inq.phone ? ` · Phone: ${inq.phone}` : ""}
                  </p>
                  <p className="text-xs text-zinc-600 leading-relaxed whitespace-pre-line pt-1">
                    {inq.message}
                  </p>
                  <p className="text-[11px] text-zinc-400">
                    Received {new Date(inq.createdAt).toLocaleString()}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openReply(inq)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#101418] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#b52e32] transition"
                  >
                    <Mail size={13} /> Reply via Email
                  </button>
                  <button
                    type="button"
                    aria-label="Delete inquiry"
                    onClick={() => handleDelete(inq.id)}
                    className="rounded-xl border border-red-100 bg-red-50/70 p-2 text-[#b52e32] hover:bg-red-100 transition"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby="reply-dialog-title"
        className="m-auto w-full max-w-lg rounded-3xl border border-zinc-200 bg-white p-0 text-[#101418] shadow-2xl"
      >
        {selected && (
          <form onSubmit={handleSendReply} className="p-6 sm:p-8 space-y-4 text-xs">
            <div className="flex items-start justify-between border-b border-zinc-100 pb-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#b52e32]">
                  Reply to {selected.name}
                </p>
                <h1 id="reply-dialog-title" className="text-lg font-extrabold font-heading">
                  {selected.email}
                </h1>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => dialogRef.current?.close()}
                className="text-zinc-400 hover:text-[#101418]"
              >
                <X size={18} />
              </button>
            </div>

            <div className="rounded-xl bg-[#f8f9fa] p-3.5 text-zinc-600">
              <strong className="text-[#101418] block mb-1">Customer Message:</strong>
              {selected.message}
            </div>

            <div>
              <label htmlFor="reply-body" className="block font-bold text-zinc-700 mb-1">
                Your Response
              </label>
              <textarea
                id="reply-body"
                required
                rows={5}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Write your reply here..."
                className="w-full rounded-xl border border-zinc-300 p-3 outline-none focus:border-[#101418]"
              />
            </div>

            <div className="flex justify-end gap-2.5 border-t border-zinc-100 pt-4">
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                className="rounded-xl border border-zinc-200 px-4 py-2 font-bold text-zinc-600 hover:bg-zinc-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={sending}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#b52e32] px-5 py-2 font-bold text-white hover:bg-[#962427] disabled:opacity-50"
              >
                <Send size={13} /> {sending ? "Sending..." : "Send Email Reply"}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </div>
  );
}
