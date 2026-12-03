import { getSupabaseClient } from "./supabase";
import { generateReceiptNumber, getCurrentBillingMonth } from "./formatters";
import type {
  Circle,
  CreateStudentInput,
  RecordPaymentInput,
  Student,
  Subscription,
} from "@/types/academy";

const STORAGE_KEYS = {
  circles: "wratel_circles_v1",
  students: "wratel_students_v1",
  subscriptions: "wratel_subscriptions_v1",
};

function makeId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `id_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function getSeedData(): {
  circles: Circle[];
  students: Student[];
  subscriptions: Subscription[];
} {
  const now = new Date().toISOString();
  const currentMonth = getCurrentBillingMonth();

  const circles: Circle[] = [
    {
      id: "c1",
      name: "حلقة الفجر للإتقان",
      teacher_name: "الشيخ محمود إبراهيم",
      schedule: "بعد الفجر يومياً",
      default_fee: 200,
      created_at: now,
    },
    {
      id: "c2",
      name: "حلقة النور (المتوسطة)",
      teacher_name: "الشيخ محمود إبراهيم",
      schedule: "السبت والاثنين والأربعاء 4 عصراً",
      default_fee: 150,
      created_at: now,
    },
    {
      id: "c3",
      name: "حلقة البراعم (النشء)",
      teacher_name: "الشيخ محمود إبراهيم",
      schedule: "الأحد والثلاثاء والخميس 5 مساءً",
      default_fee: 120,
      created_at: now,
    },
  ];

  const students: Student[] = [
    {
      id: "s1",
      full_name: "عبدالرحمن أحمد حسن",
      phone: "01012345678",
      guardian_name: "أحمد حسن",
      circle_id: "c1",
      monthly_fee: 200,
      is_active: true,
      notes: "حافظ 15 جزءاً ما شاء الله",
      joined_at: "2026-01-15",
      created_at: now,
    },
    {
      id: "s2",
      full_name: "يوسف محمد السيد",
      phone: "01123456789",
      guardian_name: "محمد السيد",
      circle_id: "c2",
      monthly_fee: 150,
      is_active: true,
      notes: null,
      joined_at: "2026-03-01",
      created_at: now,
    },
    {
      id: "s3",
      full_name: "عمر خالد إبراهيم",
      phone: "01234567890",
      guardian_name: "خالد إبراهيم",
      circle_id: "c3",
      monthly_fee: 120,
      is_active: true,
      notes: "جزء عمّ",
      joined_at: "2026-05-10",
      created_at: now,
    },
    {
      id: "s4",
      full_name: "مصطفى طارق علي",
      phone: "01098765432",
      guardian_name: "طارق علي",
      circle_id: "c1",
      monthly_fee: 200,
      is_active: true,
      notes: null,
      joined_at: "2026-02-20",
      created_at: now,
    },
    {
      id: "s5",
      full_name: "أنس ياسر محمود",
      phone: "01554321098",
      guardian_name: "ياسر محمود",
      circle_id: "c3",
      monthly_fee: 120,
      is_active: true,
      notes: null,
      joined_at: "2026-06-01",
      created_at: now,
    },
  ];

  const subscriptions: Subscription[] = [
    {
      id: "sub1",
      student_id: "s1",
      billing_month: currentMonth,
      amount_due: 200,
      amount_paid: 200,
      status: "paid",
      payment_method: "instapay",
      receipt_number: "WRT-2612-1042",
      paid_at: now,
      notes: null,
      created_at: now,
    },
    {
      id: "sub2",
      student_id: "s3",
      billing_month: currentMonth,
      amount_due: 120,
      amount_paid: 120,
      status: "paid",
      payment_method: "cash",
      receipt_number: "WRT-2612-1043",
      paid_at: now,
      notes: null,
      created_at: now,
    },
  ];

  return { circles, students, subscriptions };
}

function readLocalStore(): {
  circles: Circle[];
  students: Student[];
  subscriptions: Subscription[];
} {
  if (typeof window === "undefined") {
    return getSeedData();
  }

  const rawCircles = localStorage.getItem(STORAGE_KEYS.circles);
  const rawStudents = localStorage.getItem(STORAGE_KEYS.students);
  const rawSubs = localStorage.getItem(STORAGE_KEYS.subscriptions);

  if (!rawCircles || !rawStudents || !rawSubs) {
    const seed = getSeedData();
    localStorage.setItem(STORAGE_KEYS.circles, JSON.stringify(seed.circles));
    localStorage.setItem(STORAGE_KEYS.students, JSON.stringify(seed.students));
    localStorage.setItem(
      STORAGE_KEYS.subscriptions,
      JSON.stringify(seed.subscriptions)
    );
    return seed;
  }

  return {
    circles: JSON.parse(rawCircles) as Circle[],
    students: JSON.parse(rawStudents) as Student[],
    subscriptions: JSON.parse(rawSubs) as Subscription[],
  };
}

function writeLocalStore(data: {
  circles?: Circle[];
  students?: Student[];
  subscriptions?: Subscription[];
}) {
  if (typeof window === "undefined") return;
  if (data.circles) {
    localStorage.setItem(STORAGE_KEYS.circles, JSON.stringify(data.circles));
  }
  if (data.students) {
    localStorage.setItem(STORAGE_KEYS.students, JSON.stringify(data.students));
  }
  if (data.subscriptions) {
    localStorage.setItem(
      STORAGE_KEYS.subscriptions,
      JSON.stringify(data.subscriptions)
    );
  }
}

export async function fetchAcademyData(billingMonth: string): Promise<{
  circles: Circle[];
  students: Student[];
  subscriptions: Subscription[];
  mode: "supabase" | "local";
}> {
  const supabase = getSupabaseClient();

  if (supabase) {
    const [circlesRes, studentsRes, subsRes] = await Promise.all([
      supabase.from("circles").select("*").order("created_at", { ascending: true }),
      supabase.from("students").select("*").order("created_at", { ascending: false }),
      supabase
        .from("subscriptions")
        .select("*")
        .eq("billing_month", billingMonth),
    ]);

    if (circlesRes.error) throw circlesRes.error;
    if (studentsRes.error) throw studentsRes.error;
    if (subsRes.error) throw subsRes.error;

    return {
      circles: (circlesRes.data ?? []) as Circle[],
      students: (studentsRes.data ?? []) as Student[],
      subscriptions: (subsRes.data ?? []) as Subscription[],
      mode: "supabase",
    };
  }

  const store = readLocalStore();
  return {
    circles: store.circles,
    students: [...store.students].sort((a, b) =>
      b.created_at.localeCompare(a.created_at)
    ),
    subscriptions: store.subscriptions.filter(
      (s) => s.billing_month === billingMonth
    ),
    mode: "local",
  };
}

export async function createStudent(input: CreateStudentInput): Promise<{
  student: Student;
  subscription: Subscription | null;
}> {
  const supabase = getSupabaseClient();
  const now = new Date().toISOString();
  const billingMonth = input.billing_month ?? getCurrentBillingMonth();

  if (supabase) {
    const { data: studentData, error: studentError } = await supabase
      .from("students")
      .insert({
        full_name: input.full_name.trim(),
        phone: input.phone?.trim() || null,
        guardian_name: input.guardian_name?.trim() || null,
        circle_id: input.circle_id || null,
        monthly_fee: input.monthly_fee,
        notes: input.notes?.trim() || null,
        is_active: true,
      })
      .select()
      .single();

    if (studentError) throw studentError;
    const student = studentData as Student;

    let subscription: Subscription | null = null;
    if (input.pay_immediately) {
      subscription = await recordPayment({
        student_id: student.id,
        billing_month: billingMonth,
        amount_due: student.monthly_fee,
        amount_paid: student.monthly_fee,
        payment_method: input.payment_method ?? "cash",
      });
    }

    return { student, subscription };
  }

  const store = readLocalStore();
  const student: Student = {
    id: makeId(),
    full_name: input.full_name.trim(),
    phone: input.phone?.trim() || null,
    guardian_name: input.guardian_name?.trim() || null,
    circle_id: input.circle_id || null,
    monthly_fee: input.monthly_fee,
    is_active: true,
    notes: input.notes?.trim() || null,
    joined_at: now.slice(0, 10),
    created_at: now,
  };

  store.students.unshift(student);

  let subscription: Subscription | null = null;
  if (input.pay_immediately) {
    subscription = {
      id: makeId(),
      student_id: student.id,
      billing_month: billingMonth,
      amount_due: student.monthly_fee,
      amount_paid: student.monthly_fee,
      status: "paid",
      payment_method: input.payment_method ?? "cash",
      receipt_number: generateReceiptNumber(),
      paid_at: now,
      notes: null,
      created_at: now,
    };
    store.subscriptions.push(subscription);
  }

  writeLocalStore({
    students: store.students,
    subscriptions: store.subscriptions,
  });

  return { student, subscription };
}

export async function recordPayment(
  input: RecordPaymentInput
): Promise<Subscription> {
  const supabase = getSupabaseClient();
  const now = new Date().toISOString();
  const status =
    input.amount_paid >= input.amount_due
      ? "paid"
      : input.amount_paid > 0
      ? "partial"
      : "unpaid";

  const receiptNumber = generateReceiptNumber();

  if (supabase) {
    const { data, error } = await supabase
      .from("subscriptions")
      .upsert(
        {
          student_id: input.student_id,
          billing_month: input.billing_month,
          amount_due: input.amount_due,
          amount_paid: input.amount_paid,
          status,
          payment_method: input.payment_method,
          receipt_number: receiptNumber,
          paid_at: now,
          notes: input.notes?.trim() || null,
        },
        { onConflict: "student_id,billing_month" }
      )
      .select()
      .single();

    if (error) throw error;
    return data as Subscription;
  }

  const store = readLocalStore();
  const existingIdx = store.subscriptions.findIndex(
    (s) =>
      s.student_id === input.student_id &&
      s.billing_month === input.billing_month
  );

  const sub: Subscription = {
    id:
      existingIdx >= 0 ? store.subscriptions[existingIdx].id : makeId(),
    student_id: input.student_id,
    billing_month: input.billing_month,
    amount_due: input.amount_due,
    amount_paid: input.amount_paid,
    status,
    payment_method: input.payment_method,
    receipt_number:
      existingIdx >= 0
        ? store.subscriptions[existingIdx].receipt_number
        : receiptNumber,
    paid_at: now,
    notes: input.notes?.trim() || null,
    created_at:
      existingIdx >= 0 ? store.subscriptions[existingIdx].created_at : now,
  };

  if (existingIdx >= 0) {
    store.subscriptions[existingIdx] = sub;
  } else {
    store.subscriptions.push(sub);
  }

  writeLocalStore({ subscriptions: store.subscriptions });
  return sub;
}

export async function cancelPayment(
  studentId: string,
  billingMonth: string
): Promise<void> {
  const supabase = getSupabaseClient();

  if (supabase) {
    const { error } = await supabase
      .from("subscriptions")
      .delete()
      .eq("student_id", studentId)
      .eq("billing_month", billingMonth);
    if (error) throw error;
    return;
  }

  const store = readLocalStore();
  const nextSubs = store.subscriptions.filter(
    (s) => !(s.student_id === studentId && s.billing_month === billingMonth)
  );
  writeLocalStore({ subscriptions: nextSubs });
}

export async function deleteStudent(studentId: string): Promise<void> {
  const supabase = getSupabaseClient();

  if (supabase) {
    const { error } = await supabase
      .from("students")
      .delete()
      .eq("id", studentId);
    if (error) throw error;
    return;
  }

  const store = readLocalStore();
  writeLocalStore({
    students: store.students.filter((s) => s.id !== studentId),
    subscriptions: store.subscriptions.filter((s) => s.student_id !== studentId),
  });
}

export async function createCircle(input: {
  name: string;
  teacher_name?: string;
  schedule?: string;
  default_fee: number;
}): Promise<Circle> {
  const supabase = getSupabaseClient();
  const now = new Date().toISOString();

  if (supabase) {
    const { data, error } = await supabase
      .from("circles")
      .insert({
        name: input.name.trim(),
        teacher_name: input.teacher_name?.trim() || "الشيخ محمود إبراهيم",
        schedule: input.schedule?.trim() || null,
        default_fee: input.default_fee,
      })
      .select()
      .single();

    if (error) throw error;
    return data as Circle;
  }

  const store = readLocalStore();
  const circle: Circle = {
    id: makeId(),
    name: input.name.trim(),
    teacher_name: input.teacher_name?.trim() || "الشيخ محمود إبراهيم",
    schedule: input.schedule?.trim() || null,
    default_fee: input.default_fee,
    created_at: now,
  };
  store.circles.push(circle);
  writeLocalStore({ circles: store.circles });
  return circle;
}
