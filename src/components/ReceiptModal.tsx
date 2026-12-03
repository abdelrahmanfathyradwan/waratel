"use client";

import { MessageCircle, Printer, X } from "lucide-react";
import type { StudentWithPayment } from "@/types/academy";
import {
  PAYMENT_METHOD_LABELS,
  buildWhatsAppReceiptUrl,
  formatBillingMonthArabic,
  formatCurrency,
  formatDateArabic,
} from "@/lib/formatters";

interface ReceiptModalProps {
  student: StudentWithPayment | null;
  billingMonth: string;
  onClose: () => void;
}

export function ReceiptModal({
  student,
  billingMonth,
  onClose,
}: ReceiptModalProps) {
  if (!student || !student.subscription) return null;

  const sub = student.subscription;
  const monthLabel = formatBillingMonthArabic(billingMonth);
  const methodLabel = PAYMENT_METHOD_LABELS[sub.payment_method];
  const whatsappUrl = buildWhatsAppReceiptUrl({
    phone: student.phone,
    studentName: student.full_name,
    monthLabel,
    amount: sub.amount_paid,
    methodLabel,
    receiptNumber: sub.receipt_number,
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-md space-y-3">
        <div
          id="printable-receipt"
          className="rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="bg-emerald-900 text-white px-6 py-5 text-center relative">
            <button
              type="button"
              onClick={onClose}
              className="print:hidden absolute left-4 top-4 p-1.5 rounded-lg text-emerald-200 hover:text-white hover:bg-emerald-800"
              aria-label="إغلاق"
            >
              <X className="w-5 h-5" />
            </button>
            <p className="font-serif text-2xl font-bold text-amber-300">
              أكاديمية ورتل
            </p>
            <p className="text-xs text-emerald-100 mt-0.5">
              لتحفيظ القرآن الكريم • بإشراف الشيخ محمود إبراهيم
            </p>
            <div className="mt-3 inline-block rounded-full bg-emerald-800/90 px-3 py-1 text-xs font-semibold text-emerald-100">
              إيصال سداد اشتراك شهري
            </div>
          </div>

          {/* Body */}
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-dashed border-slate-200 pb-3">
              <span className="text-xs text-slate-500">رقم الإيصال</span>
              <span
                dir="ltr"
                className="font-mono text-sm font-bold text-slate-800"
              >
                {sub.receipt_number}
              </span>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">اسم الطالب</span>
                <span className="font-bold text-slate-900">
                  {student.full_name}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-500">الحلقة</span>
                <span className="font-medium text-slate-800">
                  {student.circle_name}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-500">عن شهر</span>
                <span className="font-semibold text-emerald-800">
                  {monthLabel}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-500">طريقة الدفع</span>
                <span className="font-medium text-slate-800">{methodLabel}</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-500">تاريخ التحصيل</span>
                <span className="font-medium text-slate-800">
                  {formatDateArabic(sub.paid_at)}
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center justify-between">
              <span className="text-sm font-bold text-emerald-900">
                المبلغ المدفوع
              </span>
              <span className="text-xl font-extrabold text-emerald-800">
                {formatCurrency(sub.amount_paid)}
              </span>
            </div>

            <p className="text-center text-xs text-slate-400 pt-1">
              بارك الله فيكم وجعل القرآن العظيم ربيع قلوبنا
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="print:hidden flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-white border border-slate-200 px-4 py-3 text-sm font-bold text-slate-800 shadow-sm hover:bg-slate-50 transition-colors"
          >
            <Printer className="w-4 h-4 text-slate-600" />
            طباعة الإيصال
          </button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#1ebe5b] transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            إرسال واتساب
          </a>
        </div>
      </div>
    </div>
  );
}
