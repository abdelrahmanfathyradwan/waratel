import type { PaymentMethod } from "@/types/academy";

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: "نقدي (كاش)",
  vodafone_cash: "فودافون كاش",
  instapay: "إنستاباي",
  bank_transfer: "تحويل بنكي",
};

export const ARABIC_MONTHS = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
];

export function getCurrentBillingMonth(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function shiftBillingMonth(monthStr: string, delta: number): string {
  if (!monthStr || !monthStr.includes("-")) return getCurrentBillingMonth();
  const [yStr, mStr] = monthStr.split("-");
  const date = new Date(Number(yStr), Number(mStr) - 1 + delta, 1);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function formatBillingMonthArabic(monthStr: string): string {
  if (!monthStr || !monthStr.includes("-")) return "...";
  const [yStr, mStr] = monthStr.split("-");
  const monthIdx = Number(mStr) - 1;
  const monthName = ARABIC_MONTHS[monthIdx] ?? mStr;
  return `${monthName} ${yStr}`;
}

export function formatCurrency(amount: number): string {
  return `${new Intl.NumberFormat("ar-EG").format(amount)} ج.م`;
}

export function formatDateArabic(iso: string): string {
  try {
    return new Intl.DateTimeFormat("ar-EG", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function generateReceiptNumber(): string {
  const now = new Date();
  const y = String(now.getFullYear()).slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `WRT-${y}${m}-${rand}`;
}

export function buildWhatsAppReceiptUrl(params: {
  phone: string | null;
  studentName: string;
  monthLabel: string;
  amount: number;
  methodLabel: string;
  receiptNumber: string;
}): string {
  const message = [
    `السلام عليكم ورحمة الله وبركاته 🌿`,
    `*أكاديمية ورتل لتحفيظ القرآن الكريم*`,
    `بإشراف الشيخ محمود إبراهيم`,
    `───────────────`,
    `✅ تم استلام اشتراك شهر: *${params.monthLabel}*`,
    `👤 الطالب: *${params.studentName}*`,
    `💰 المبلغ: *${params.amount} ج.م* (${params.methodLabel})`,
    `🧾 رقم الإيصال: \`${params.receiptNumber}\``,
    `───────────────`,
    `بارك الله فيكم ونفع بكم القرآن الكريم.`,
  ].join("\n");

  const cleanPhone = (params.phone ?? "").replace(/\D/g, "");
  const normalizedPhone = cleanPhone.startsWith("01")
    ? `2${cleanPhone}`
    : cleanPhone;

  const encoded = encodeURIComponent(message);
  return normalizedPhone
    ? `https://wa.me/${normalizedPhone}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}
