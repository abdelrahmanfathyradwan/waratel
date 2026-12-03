"use client";

import { useState } from "react";
import { BookOpen, Plus, X } from "lucide-react";
import type { Circle } from "@/types/academy";
import { formatCurrency } from "@/lib/formatters";

interface CirclesModalProps {
  isOpen: boolean;
  onClose: () => void;
  circles: Circle[];
  onCreateCircle: (input: {
    name: string;
    teacher_name?: string;
    schedule?: string;
    default_fee: number;
  }) => Promise<void>;
}

export function CirclesModal({
  isOpen,
  onClose,
  circles,
  onCreateCircle,
}: CirclesModalProps) {
  const [name, setName] = useState("");
  const [schedule, setSchedule] = useState("");
  const [defaultFee, setDefaultFee] = useState("150");
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      await onCreateCircle({
        name: name.trim(),
        teacher_name: "الشيخ محمود إبراهيم",
        schedule: schedule.trim() || undefined,
        default_fee: Number(defaultFee) || 150,
      });
      setName("");
      setSchedule("");
      setDefaultFee("150");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 bg-emerald-900 text-white">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-amber-300" />
            <div>
              <h2 className="font-bold text-lg">حلقات الأكاديمية</h2>
              <p className="text-xs text-emerald-200">
                إدارة حلقات التحفيظ وقيمة الاشتراك الافتراضي لكل حلقة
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

        <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* قائمة الحلقات الحالية */}
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-slate-700">الحلقات الحالية</h3>
            {circles.length === 0 ? (
              <p className="text-sm text-slate-500">لا توجد حلقات مضافة بعد.</p>
            ) : (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {circles.map((circle) => (
                  <div
                    key={circle.id}
                    className="flex items-center justify-between px-4 py-3"
                  >
                    <div>
                      <p className="font-bold text-slate-800 text-sm">
                        {circle.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {circle.schedule || "بدون موعد محدد"} • {circle.teacher_name}
                      </p>
                    </div>
                    <span className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-bold text-emerald-800">
                      {formatCurrency(circle.default_fee)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* إضافة حلقة جديدة */}
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3"
          >
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-emerald-700" />
              إضافة حلقة جديدة
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="اسم الحلقة"
                className="sm:col-span-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
              <input
                type="number"
                min={0}
                step={10}
                value={defaultFee}
                onChange={(e) => setDefaultFee(e.target.value)}
                placeholder="الاشتراك"
                className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-2.5">
              <input
                type="text"
                value={schedule}
                onChange={(e) => setSchedule(e.target.value)}
                placeholder="الموعد (مثال: السبت والثلاثاء 5 عصراً)"
                className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
              >
                {submitting ? "إضافة..." : "إضافة"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
