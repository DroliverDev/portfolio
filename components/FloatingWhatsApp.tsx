"use client";

import { useMemo, useState } from "react";
import { MessageCircle, PenSquare, SendHorizontal, X } from "lucide-react";
import type { Language } from "@/data/portfolio-data";

type FloatingWhatsAppProps = {
  language: Language;
  phoneNumber: string;
  sendLabel: string;
  placeholder: string;
  defaultMessage: string;
};

export function FloatingWhatsApp({
  language,
  phoneNumber,
  sendLabel,
  placeholder,
  defaultMessage,
}: FloatingWhatsAppProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState(defaultMessage);

  const whatsappUrl = useMemo(() => {
    const text = encodeURIComponent(message.trim() || defaultMessage);
    return `https://wa.me/${phoneNumber}?text=${text}`;
  }, [defaultMessage, message, phoneNumber]);

  return (
    <div id="contact" className="fixed bottom-5 right-5 z-40 sm:bottom-8 sm:right-8">
      {isOpen ? (
        <div className="mb-3 w-[min(90vw,22rem)] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl shadow-slate-300/50">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-semibold text-slate-700">
              WhatsApp {language === "pt" ? "direto" : "direct"}
            </p>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="rounded-full p-1 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
              aria-label="Close WhatsApp chat preview"
            >
              <X size={16} />
            </button>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2">
            <input
              type="text"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder={placeholder}
              className="w-full bg-transparent px-2 py-1 text-sm text-slate-700 outline-none placeholder:text-slate-400"
            />
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg bg-[#001540] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#0a2757]"
            >
              {sendLabel}
              <SendHorizontal size={14} />
            </a>
          </div>
        </div>
      ) : null}

      <div className="flex items-end gap-2">
        <button
          type="button"
          onClick={() => setIsOpen((current) => !current)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-md shadow-slate-300/40 transition duration-300 hover:border-teal-400 hover:text-teal-700"
          aria-label="Open WhatsApp input preview"
        >
          <PenSquare size={18} />
        </button>

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg shadow-emerald-200 transition duration-300 hover:scale-105"
          aria-label="Open WhatsApp chat"
        >
          <MessageCircle size={26} />
        </a>
      </div>
    </div>
  );
}
