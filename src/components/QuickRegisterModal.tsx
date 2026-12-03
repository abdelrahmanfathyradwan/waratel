"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Plus, UserPlus, X } from "lucide-react";
import type { Circle, CreateStudentInput, PaymentMethod } from "@/types/academy";
import { PAYMENT_METHOD_LABELS, formatBillingMonthArabic } from "@/lib/formatters";

interface QuickRegisterModalProps {
  isOpen: boolean;
  onClose: () => void;
  circles: Circle[];
  billingMonth: string;
  onSubmit: (input: CreateStudentInput) => Promise<void>;
}

const PAYMENT_METHODS: PaymentMethod[] = [
  "cash",
  "vodafone_cash",
  "instapay",
  "bank_transfer",
];

export function QuickRegisterModal({
  isOpen,
  onClose,
  circles,
  billingMonth,
  onSubmit,
}: QuickRegisterModalProps) {
  const nameInputRef = useRef<HTMLInputElement>(null);

  const defaultCircle = circles[0] ?? null;
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [circleId, setCircleId] = useState<string>(defaultCircle?.id ?? "");
  const [monthlyFee, setMonthlyFee] = useState<string>(
    String(defaultCircle?.default_fee ?? 150)
  );
  const [payImmediately, setPayImmediately] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => nameInputRef.current?.focus(), 40);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCircleChange = (nextCircleId: string) => {
    setCircleId(nextCircleId);
    const found = circles.find((c) => c.id === nextCircleId);
    if (found) {
      setMonthlyFee(String(found.default_fee));
    }
  };

  const resetForm = () => {
    setFullName("");
    setPhone("");
    setGuardianName("");
    setNotes("");
    setError(null);
    setTimeout(() => nameInputRef.current?.focus(), 40);
  };

  const handleSave = async (keepOpen: boolean) => {
    if (!fullName.trim()) {
      setError("يرجى كتابة اسم الطالب أولاً");
      nameInputRef.current?.focus();
      return;
    }

    const feeNum = Number(monthlyFee);
    if (Number.isNaN(feeNum) || feeNum < 0) {
      setError("يرجى إدخال قيمة اشتراك صحيحة");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onSubmit(
        {
          full_name: fullName.trim(),
          phone: phone.trim() || undefined,
          guardian_name: guardianName.trim() || undefined,
          circle_id: circleId || null,
          monthly_fee: feeNum,
          notes: notes.trim() || undefined,
          pay_immediately: payImmediately,
          payment_method: paymentMethod,
          billing_month: billingMonth,
        }
      );

      if (keepOpen) {
        resetForm();
      } else {
        resetForm();
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "حدث خطأ أثناء الحفظ");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div
        className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-register-title"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-emerald-900 text-white">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-800/80 text-amber-300">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 id="quick-register-title" className="text-lg font-bold">
                تسجيل طالب جديد بسرعة
              </h2>
              <p className="text-xs text-emerald-200">
                أدخل الاسم واختر الحلقة — الباقي اختياري للسرعة
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-emerald-200 hover:text-white hover:bg-emerald-800 transition-colors"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSave(false);
          }}
          className="p-6 space-y-4"
        >
          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-sm text-rose-700 font-medium">
              {error}
            </div>
          )}

          {/* اسم الطالب */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              اسم الطالب <span className="text-rose-500">*</span>
            </label>
            <input
              ref={nameInputRef}
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="مثال: عبدالرحمن محمد علي"
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>

          {/* الحلقة + الاشتراك */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                الحلقة
              </label>
              <select
                value={circleId}
                onChange={(e) => handleCircleChange(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              >
                <option value="">بدون حلقة محددة</option>
                {circles.map((circle) => (
                  <option key={circle.id} value={circle.id}>
                    {circle.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                الاشتراك الشهري (ج.م)
              </label>
              <input
                type="number"
                min={0}
                step={10}
                value={monthlyFee}
                onChange={(e) => setMonthlyFee(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-slate-900 font-semibold focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>
          </div>

          {/* الهاتف + ولي الأمر */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1.5">
                رقم الواتساب / الهاتف
              </label>
              <input
                type="tel"
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01012345678"
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2 text-left text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1.5">
                اسم ولي الأمر (اختياري)
              </label>
              <input
                type="text"
                value={guardianName}
                onChange={(e) => setGuardianName(e.target.value)}
                placeholder="مثال: أ. محمد علي"
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2 text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>
          </div>

          {/* تحصيل فوري */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 space-y-3">
            <label className="flex items-center justify-between cursor-pointer select-none">
              <div className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={payImmediately}
                  onChange={(e) => setPayImmediately(e.target.checked)}
                  className="h-4 w-4 rounded border-emerald-400 text-emerald-700 focus:ring-emerald-600"
                />
                <span className="text-sm font-bold text-emerald-900">
                  تحصيل اشتراك ({formatBillingMonthArabic(billingMonth)}) فور التسجيل
                </span>
              </div>
              <CheckCircle2
                className={`w-4 h-4 ${
                  payImmediately ? "text-emerald-600" : "text-slate-300"
                }`}
              />
            </label>

            {payImmediately && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1">
                {PAYMENT_METHODS.map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all ${
                      paymentMethod === method
                        ? "bg-emerald-700 text-white shadow-xs"
                        : "bg-white text-slate-600 border border-slate-200 hover:border-emerald-300"
                    }`}
                  >
                    {PAYMENT_METHOD_LABELS[method]}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ملاحظات مختصرة */}
          <div>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="ملاحظات سريعة (اختياري): مثل مقدار الحفظ أو خصم خاص..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-emerald-600 focus:outline-none"
            />
          </div>

          {/* الأزرار */}
          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleSave(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-700 bg-white px-4 py-2.5 text-sm font-bold text-emerald-800 hover:bg-emerald-50 disabled:opacity-50 transition-colors"
            >
              <Plus className="w-4 h-4" />
              حفظ وإضافة طالب آخر
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-50 transition-colors"
            >
              {submitting ? "جاري الحفظ..." : "حفظ الطالب"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
