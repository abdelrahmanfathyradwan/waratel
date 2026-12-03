"use client";

import { useState } from "react";
import { Banknote, X } from "lucide-react";
import type { PaymentMethod, StudentWithPayment } from "@/types/academy";
import {
  PAYMENT_METHOD_LABELS,
  formatBillingMonthArabic,
} from "@/lib/formatters";

interface QuickPayModalProps {
  student: StudentWithPayment | null;
  billingMonth: string;
  onClose: () => void;
  onConfirm: (params: {
    student: StudentWithPayment;
    amountPaid: number;
    method: PaymentMethod;
    notes?: string;
  }) => Promise<void>;
}

const METHODS: PaymentMethod[] = [
  "cash",
  "vodafone_cash",
  "instapay",
  "bank_transfer",
];

export function QuickPayModal({
  student,
  billingMonth,
  onClose,
  onConfirm,
}: QuickPayModalProps) {
  const [amount, setAmount] = useState(() =>
    student ? String(student.subscription?.amount_paid ?? student.monthly_fee) : ""
  );
  const [method, setMethod] = useState<PaymentMethod>(
    () => student?.subscription?.payment_method ?? "cash"
  );
  const [notes, setNotes] = useState(
    () => student?.subscription?.notes ?? ""
  );
  const [submitting, setSubmitting] = useState(false);

  if (!student) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (Number.isNaN(num) || num <= 0) return;

    setSubmitting(true);
    try {
      await onConfirm({
        student,
        amountPaid: num,
        method,
        notes: notes.trim() || undefined,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 bg-emerald-900 text-white">
          <div className="flex items-center gap-2.5">
            <Banknote className="w-5 h-5 text-amber-300" />
            <div>
              <h3 className="font-bold text-base">تسجيل دفعة اشتراك</h3>
              <p className="text-xs text-emerald-200">
                {student.full_name} • {formatBillingMonthArabic(billingMonth)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-emerald-200 hover:text-white hover:bg-emerald-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-5 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              المبلغ المحصل (ج.م)
            </label>
            <input
              type="number"
              min={1}
              step={5}
              autoFocus
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-lg font-bold text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
            <p className="text-xs text-slate-500 mt-1">
              الاشتراك الشهري المقرر: {student.monthly_fee} ج.م
            </p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              طريقة الدفع
            </label>
            <div className="grid grid-cols-2 gap-2">
              {METHODS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMethod(m)}
                  className={`rounded-xl px-3 py-2 text-sm font-semibold border transition-all ${
                    method === m
                      ? "bg-emerald-700 text-white border-emerald-700"
                      : "bg-white text-slate-700 border-slate-200 hover:border-emerald-300"
                  }`}
                >
                  {PAYMENT_METHOD_LABELS[m]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1.5">
              ملاحظات الدفع (اختياري)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="مثال: سداد جزئي أو خصم أخوة..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:bg-white focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-emerald-700 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              {submitting ? "جاري التسجيل..." : "تأكيد التحصيل"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
