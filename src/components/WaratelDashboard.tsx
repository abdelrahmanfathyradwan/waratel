"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cloud,
  CreditCard,
  Database,
  FileText,
  Phone,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Users,
  Wallet,
} from "lucide-react";
import type {
  Circle,
  CreateStudentInput,
  PaymentMethod,
  Student,
  StudentWithPayment,
  Subscription,
} from "@/types/academy";
import {
  cancelPayment,
  createCircle,
  createStudent,
  deleteStudent,
  fetchAcademyData,
  recordPayment,
} from "@/lib/academy-service";
import {
  PAYMENT_METHOD_LABELS,
  formatBillingMonthArabic,
  formatCurrency,
  getCurrentBillingMonth,
  shiftBillingMonth,
} from "@/lib/formatters";
import { QuickRegisterModal } from "./QuickRegisterModal";
import { QuickPayModal } from "./QuickPayModal";
import { ReceiptModal } from "./ReceiptModal";
import { CirclesModal } from "./CirclesModal";

type StatusFilter = "all" | "unpaid" | "paid";

export function WaratelDashboard() {
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [billingMonth, setBillingMonth] = useState<string>("");
  const [circles, setCircles] = useState<Circle[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [mode, setMode] = useState<"supabase" | "local">("local");
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [circleFilter, setCircleFilter] = useState<string>("all");

  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [isCirclesOpen, setIsCirclesOpen] = useState(false);
  const [payModalStudent, setPayModalStudent] =
    useState<StudentWithPayment | null>(null);
  const [receiptStudent, setReceiptStudent] =
    useState<StudentWithPayment | null>(null);

  const [busyStudentId, setBusyStudentId] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    studentForReceipt?: StudentWithPayment;
  } | null>(null);

  const showToast = useCallback(
    (message: string, studentForReceipt?: StudentWithPayment) => {
      setToast({ message, studentForReceipt });
      setTimeout(() => {
        setToast((prev) => (prev?.message === message ? null : prev));
      }, 4500);
    },
    []
  );

  useEffect(() => {
    let active = true;
    const targetMonth = billingMonth || getCurrentBillingMonth();

    fetchAcademyData(targetMonth)
      .then((data) => {
        if (!active) return;
        if (!billingMonth) {
          setBillingMonth(targetMonth);
        }
        setCircles(data.circles);
        setStudents(data.students);
        setSubscriptions(data.subscriptions);
        setMode(data.mode);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        console.error(err);
        setLoading(false);
        showToast("تعذر تحميل البيانات، يرجى المحاولة مرة أخرى");
      });

    return () => {
      active = false;
    };
  }, [billingMonth, showToast]);

  // اختصارات لوحة المفاتيح للسرعة الفائقة:
  // / أو Ctrl+K للبحث الفوري، Alt+N لتسجيل طالب جديد
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT";

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (!isTyping && e.key === "/") {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.altKey && e.key.toLowerCase() === "n") {
        e.preventDefault();
        setIsRegisterOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const enrichedStudents: StudentWithPayment[] = useMemo(() => {
    const circleMap = new Map(circles.map((c) => [c.id, c.name]));
    const subMap = new Map(subscriptions.map((s) => [s.student_id, s]));

    return students.map((student) => ({
      ...student,
      circle_name:
        (student.circle_id ? circleMap.get(student.circle_id) : null) ??
        "غير محدد",
      subscription: subMap.get(student.id) ?? null,
    }));
  }, [circles, students, subscriptions]);

  const stats = useMemo(() => {
    let totalExpected = 0;
    let totalCollected = 0;
    let paidCount = 0;

    for (const s of enrichedStudents) {
      totalExpected += s.monthly_fee;
      if (s.subscription && s.subscription.amount_paid > 0) {
        totalCollected += s.subscription.amount_paid;
        if (s.subscription.status === "paid") {
          paidCount += 1;
        }
      }
    }

    const totalRemaining = Math.max(0, totalExpected - totalCollected);
    const unpaidCount = Math.max(0, enrichedStudents.length - paidCount);
    const rate =
      totalExpected > 0
        ? Math.min(100, Math.round((totalCollected / totalExpected) * 100))
        : 0;

    return {
      totalExpected,
      totalCollected,
      totalRemaining,
      paidCount,
      unpaidCount,
      totalStudents: enrichedStudents.length,
      rate,
    };
  }, [enrichedStudents]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedStudents.filter((s) => {
      if (circleFilter !== "all" && s.circle_id !== circleFilter) {
        return false;
      }
      const isPaid = s.subscription?.status === "paid";
      if (statusFilter === "paid" && !isPaid) return false;
      if (statusFilter === "unpaid" && isPaid) return false;

      if (q) {
        const hay = `${s.full_name} ${s.phone ?? ""} ${s.guardian_name ?? ""} ${s.circle_name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enrichedStudents, circleFilter, statusFilter, searchQuery]);

  const handleRegisterStudent = async (input: CreateStudentInput) => {
    const { student, subscription } = await createStudent(input);
    setStudents((prev) => [student, ...prev]);
    if (subscription) {
      setSubscriptions((prev) => [
        ...prev.filter((s) => s.student_id !== student.id),
        subscription,
      ]);
      const circleName =
        circles.find((c) => c.id === student.circle_id)?.name ?? "غير محدد";
      showToast(`تم تسجيل "${student.full_name}" وتحصيل الاشتراك بنجاح`, {
        ...student,
        circle_name: circleName,
        subscription,
      });
    } else {
      showToast(`تم تسجيل الطالب "${student.full_name}" بنجاح`);
    }
  };

  const handleOneClickPay = async (
    student: StudentWithPayment,
    method: PaymentMethod = "cash"
  ) => {
    setBusyStudentId(student.id);
    try {
      const sub = await recordPayment({
        student_id: student.id,
        billing_month: billingMonth,
        amount_due: student.monthly_fee,
        amount_paid: student.monthly_fee,
        payment_method: method,
      });

      setSubscriptions((prev) => [
        ...prev.filter((s) => s.student_id !== student.id),
        sub,
      ]);

      showToast(
        `تم تحصيل ${formatCurrency(sub.amount_paid)} من ${student.full_name}`,
        { ...student, subscription: sub }
      );
    } finally {
      setBusyStudentId(null);
    }
  };

  const handleCustomPayConfirm = async (params: {
    student: StudentWithPayment;
    amountPaid: number;
    method: PaymentMethod;
    notes?: string;
  }) => {
    setBusyStudentId(params.student.id);
    try {
      const sub = await recordPayment({
        student_id: params.student.id,
        billing_month: billingMonth,
        amount_due: params.student.monthly_fee,
        amount_paid: params.amountPaid,
        payment_method: params.method,
        notes: params.notes,
      });

      setSubscriptions((prev) => [
        ...prev.filter((s) => s.student_id !== params.student.id),
        sub,
      ]);

      showToast(
        `تم تسجيل دفعة ${formatCurrency(sub.amount_paid)} للطالب ${params.student.full_name}`,
        { ...params.student, subscription: sub }
      );
    } finally {
      setBusyStudentId(null);
    }
  };

  const handleUndoPayment = async (student: StudentWithPayment) => {
    setBusyStudentId(student.id);
    try {
      await cancelPayment(student.id, billingMonth);
      setSubscriptions((prev) =>
        prev.filter((s) => s.student_id !== student.id)
      );
      showToast(`تم إلغاء سداد ${student.full_name} لهذا الشهر`);
    } finally {
      setBusyStudentId(null);
    }
  };

  const handleDeleteStudent = async (student: StudentWithPayment) => {
    if (!window.confirm(`هل أنت متأكد من حذف الطالب "${student.full_name}"؟`)) {
      return;
    }
    setBusyStudentId(student.id);
    try {
      await deleteStudent(student.id);
      setStudents((prev) => prev.filter((s) => s.id !== student.id));
      setSubscriptions((prev) =>
        prev.filter((s) => s.student_id !== student.id)
      );
      showToast(`تم حذف الطالب "${student.full_name}"`);
    } finally {
      setBusyStudentId(null);
    }
  };

  const handleCreateCircle = async (input: {
    name: string;
    teacher_name?: string;
    schedule?: string;
    default_fee: number;
  }) => {
    const circle = await createCircle(input);
    setCircles((prev) => [...prev, circle]);
    showToast(`تمت إضافة "${circle.name}" بنجاح`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-emerald-900/10 bg-white/90 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          {/* Brand */}
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-800 to-emerald-950 text-amber-300 shadow-sm">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-serif text-2xl font-bold text-emerald-950 leading-none">
                  أكاديمية ورتل
                </h1>
                <span className="hidden sm:inline-flex items-center rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                  لتحفيظ القرآن الكريم
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                بإشراف فضيلة{" "}
                <span className="font-semibold text-emerald-800">
                  الشيخ محمود إبراهيم
                </span>
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2.5">
            {/* Connection Badge */}
            <div
              title={
                mode === "supabase"
                  ? "متصل بقاعدة بيانات Supabase"
                  : "يعمل بالبيانات المحلية — أضف مفاتيح Supabase في .env.local للمزامنة السحابية"
              }
              className={`hidden md:inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold border ${
                mode === "supabase"
                  ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                  : "bg-amber-50 text-amber-800 border-amber-200"
              }`}
            >
              {mode === "supabase" ? (
                <Cloud className="w-3.5 h-3.5" />
              ) : (
                <Database className="w-3.5 h-3.5" />
              )}
              {mode === "supabase" ? "متصل بـ Supabase" : "وضع التجربة المحلي"}
            </div>

            <button
              type="button"
              onClick={() => setIsCirclesOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <BookOpen className="w-4 h-4 text-emerald-700" />
              <span className="hidden sm:inline">الحلقات</span>
            </button>

            <button
              type="button"
              onClick={() => setIsRegisterOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-800 active:scale-[0.99] transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>تسجيل طالب</span>
              <kbd className="hidden lg:inline-block rounded bg-emerald-800/80 px-1.5 py-0.5 text-[10px] font-mono text-emerald-100">
                Alt+N
              </kbd>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 py-6 space-y-6">
        {/* Month Selector + Quick Hint */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 rounded-2xl bg-white border border-slate-200 p-1 shadow-xs">
            <button
              type="button"
              onClick={() =>
                setBillingMonth((m) => shiftBillingMonth(m, -1))
              }
              className="p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition-colors"
              aria-label="الشهر السابق"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 px-3 py-1">
              <Calendar className="w-4 h-4 text-emerald-700" />
              <span className="text-sm font-bold text-slate-800 min-w-[110px] text-center">
                {formatBillingMonthArabic(billingMonth)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setBillingMonth((m) => shiftBillingMonth(m, 1))}
              className="p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition-colors"
              aria-label="الشهر التالي"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-slate-500">
            تلميح للسرعة: اضغط{" "}
            <kbd className="rounded bg-white border border-slate-200 px-1.5 py-0.5 font-mono text-slate-700">
              /
            </kbd>{" "}
            للبحث السريع، أو{" "}
            <kbd className="rounded bg-white border border-slate-200 px-1.5 py-0.5 font-mono text-slate-700">
              Alt+N
            </kbd>{" "}
            لتسجيل طالب جديد
          </p>
        </div>

        {/* KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                إجمالي التحصيل
              </span>
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
                <Wallet className="w-4 h-4" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-extrabold text-emerald-800">
              {formatCurrency(stats.totalCollected)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              من أصل {formatCurrency(stats.totalExpected)} مستحقة
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                المتبقي للتحصيل
              </span>
              <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-extrabold text-amber-700">
              {formatCurrency(stats.totalRemaining)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {stats.unpaidCount} طالب لم يسددوا بعد
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                نسبة التحصيل
              </span>
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <p className="text-2xl font-extrabold text-slate-900">
                {stats.rate}%
              </p>
              <span className="text-xs text-slate-500">
                ({stats.paidCount} / {stats.totalStudents} طالب)
              </span>
            </div>
            <div className="mt-2.5 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                style={{ width: `${stats.rate}%` }}
              />
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                إجمالي الطلاب
              </span>
              <div className="p-2 rounded-xl bg-slate-100 text-slate-700">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-extrabold text-slate-900">
              {stats.totalStudents}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              موزعون على {circles.length} حلقات تحفيظ
            </p>
          </div>
        </section>

        {/* Search & Filters */}
        <section className="rounded-2xl bg-white border border-slate-200/80 p-4 shadow-xs space-y-3">
          <div className="flex flex-col md:flex-row gap-3">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث باسم الطالب أو رقم الهاتف أو الحلقة..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pr-10 pl-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
              />
            </div>

            {/* Circle Filter */}
            <select
              value={circleFilter}
              onChange={(e) => setCircleFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700 focus:bg-white focus:border-emerald-600 focus:outline-none"
            >
              <option value="all">كل الحلقات</option>
              {circles.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            {/* Status Tabs */}
            <div className="inline-flex rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setStatusFilter("all")}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
                  statusFilter === "all"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                الكل ({stats.totalStudents})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter("unpaid")}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
                  statusFilter === "unpaid"
                    ? "bg-white text-amber-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                لم يسددوا ({stats.unpaidCount})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter("paid")}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
                  statusFilter === "paid"
                    ? "bg-white text-emerald-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                تم السداد ({stats.paidCount})
              </button>
            </div>
          </div>
        </section>

        {/* Students Collection Table / Cards */}
        <section className="rounded-2xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-slate-500 text-sm">
              جاري تحميل بيانات الطلاب...
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <p className="text-slate-600 font-semibold">
                لا يوجد طلاب مطابقون للبحث الحالي
              </p>
              <button
                type="button"
                onClick={() => setIsRegisterOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800"
              >
                <Plus className="w-4 h-4" />
                تسجيل طالب جديد
              </button>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-right">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/80 text-xs font-bold text-slate-500">
                      <th className="px-5 py-3.5">الطالب</th>
                      <th className="px-4 py-3.5">الحلقة</th>
                      <th className="px-4 py-3.5">الاشتراك</th>
                      <th className="px-4 py-3.5">الحالة ({formatBillingMonthArabic(billingMonth)})</th>
                      <th className="px-5 py-3.5 text-left">إجراء سريع</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredStudents.map((student) => {
                      const sub = student.subscription;
                      const isPaid = sub?.status === "paid";
                      const isPartial = sub?.status === "partial";
                      const isBusy = busyStudentId === student.id;

                      return (
                        <tr
                          key={student.id}
                          className="hover:bg-emerald-50/30 transition-colors"
                        >
                          <td className="px-5 py-3.5">
                            <div className="font-bold text-slate-900">
                              {student.full_name}
                            </div>
                            <div className="flex items-center gap-3 text-xs text-slate-500 mt-0.5">
                              {student.phone && (
                                <span
                                  dir="ltr"
                                  className="inline-flex items-center gap-1"
                                >
                                  <Phone className="w-3 h-3" />
                                  {student.phone}
                                </span>
                              )}
                              {student.guardian_name && (
                                <span>ولي الأمر: {student.guardian_name}</span>
                              )}
                            </div>
                          </td>

                          <td className="px-4 py-3.5">
                            <span className="inline-flex items-center rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                              {student.circle_name}
                            </span>
                          </td>

                          <td className="px-4 py-3.5 font-bold text-slate-800">
                            {formatCurrency(student.monthly_fee)}
                          </td>

                          <td className="px-4 py-3.5">
                            {isPaid ? (
                              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-800">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                <span>تم السداد</span>
                                <span className="text-emerald-600 font-medium">
                                  • {PAYMENT_METHOD_LABELS[sub.payment_method]}
                                </span>
                              </div>
                            ) : isPartial ? (
                              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-bold text-amber-800">
                                <Clock className="w-3.5 h-3.5" />
                                <span>
                                  جزئي ({formatCurrency(sub.amount_paid)})
                                </span>
                              </div>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 border border-rose-200 px-3 py-1 text-xs font-bold text-rose-700">
                                لم يسدد
                              </span>
                            )}
                          </td>

                          <td className="px-5 py-3.5">
                            <div className="flex items-center justify-end gap-2">
                              {!isPaid ? (
                                <>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() =>
                                      void handleOneClickPay(student, "cash")
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50 transition-colors"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    تحصيل فوري ({student.monthly_fee})
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => setPayModalStudent(student)}
                                    title="تحديد طريقة دفع أو مبلغ مختلف"
                                    className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                                  >
                                    <CreditCard className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => setReceiptStudent(student)}
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 transition-colors"
                                  >
                                    <FileText className="w-3.5 h-3.5" />
                                    إيصال / واتساب
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() =>
                                      void handleUndoPayment(student)
                                    }
                                    title="التراجع عن السداد لهذا الشهر"
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-amber-700 hover:bg-amber-50 transition-colors"
                                  >
                                    <RotateCcw className="w-4 h-4" />
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleDeleteStudent(student)}
                                title="حذف الطالب"
                                className="p-1.5 rounded-lg text-slate-300 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="md:hidden divide-y divide-slate-100">
                {filteredStudents.map((student) => {
                  const sub = student.subscription;
                  const isPaid = sub?.status === "paid";
                  const isBusy = busyStudentId === student.id;

                  return (
                    <div key={student.id} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-slate-900">
                            {student.full_name}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {student.circle_name} •{" "}
                            {formatCurrency(student.monthly_fee)}
                          </p>
                        </div>
                        {isPaid ? (
                          <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-bold text-emerald-800">
                            تم السداد
                          </span>
                        ) : (
                          <span className="rounded-full bg-rose-50 border border-rose-200 px-2.5 py-1 text-[11px] font-bold text-rose-700">
                            لم يسدد
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {!isPaid ? (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                void handleOneClickPay(student, "cash")
                              }
                              className="flex-1 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-bold text-white"
                            >
                              تحصيل فوري ({student.monthly_fee} ج.م)
                            </button>
                            <button
                              type="button"
                              onClick={() => setPayModalStudent(student)}
                              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700"
                            >
                              تخصيص
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => setReceiptStudent(student)}
                              className="flex-1 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-800"
                            >
                              عرض الإيصال / واتساب
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleUndoPayment(student)}
                              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600"
                            >
                              تراجع
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>
      </main>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 left-5 z-50 flex items-center gap-3 rounded-2xl bg-slate-900 px-4 py-3 text-sm text-white shadow-xl border border-slate-700">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast.message}</span>
          {toast.studentForReceipt && (
            <button
              type="button"
              onClick={() => {
                setReceiptStudent(toast.studentForReceipt ?? null);
                setToast(null);
              }}
              className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-emerald-500"
            >
              إيصال / واتساب
            </button>
          )}
        </div>
      )}

      {/* Modals */}
      {isRegisterOpen && (
        <QuickRegisterModal
          isOpen={isRegisterOpen}
          onClose={() => setIsRegisterOpen(false)}
          circles={circles}
          billingMonth={billingMonth}
          onSubmit={handleRegisterStudent}
        />
      )}

      {payModalStudent && (
        <QuickPayModal
          key={payModalStudent.id}
          student={payModalStudent}
          billingMonth={billingMonth}
          onClose={() => setPayModalStudent(null)}
          onConfirm={handleCustomPayConfirm}
        />
      )}

      <ReceiptModal
        student={receiptStudent}
        billingMonth={billingMonth}
        onClose={() => setReceiptStudent(null)}
      />

      <CirclesModal
        isOpen={isCirclesOpen}
        onClose={() => setIsCirclesOpen(false)}
        circles={circles}
        onCreateCircle={handleCreateCircle}
      />
    </div>
  );
}
