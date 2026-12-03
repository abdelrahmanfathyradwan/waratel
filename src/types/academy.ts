export type PaymentMethod =
  | "cash"
  | "vodafone_cash"
  | "instapay"
  | "bank_transfer";

export type SubscriptionStatus = "paid" | "partial" | "unpaid";

export interface Circle {
  id: string;
  name: string;
  teacher_name: string;
  schedule: string | null;
  default_fee: number;
  created_at: string;
}

export interface Student {
  id: string;
  full_name: string;
  phone: string | null;
  guardian_name: string | null;
  circle_id: string | null;
  monthly_fee: number;
  is_active: boolean;
  notes: string | null;
  joined_at: string;
  created_at: string;
}

export interface Subscription {
  id: string;
  student_id: string;
  billing_month: string; // YYYY-MM
  amount_due: number;
  amount_paid: number;
  status: SubscriptionStatus;
  payment_method: PaymentMethod;
  receipt_number: string;
  paid_at: string;
  notes: string | null;
  created_at: string;
}

export interface StudentWithPayment extends Student {
  circle_name: string;
  subscription: Subscription | null;
}

export interface CreateStudentInput {
  full_name: string;
  phone?: string;
  guardian_name?: string;
  circle_id?: string | null;
  monthly_fee: number;
  notes?: string;
  pay_immediately?: boolean;
  payment_method?: PaymentMethod;
  billing_month?: string;
}

export interface RecordPaymentInput {
  student_id: string;
  billing_month: string;
  amount_due: number;
  amount_paid: number;
  payment_method: PaymentMethod;
  notes?: string;
}
