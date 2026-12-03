export interface PlanRow {
  id: string;
  code: string;
  price: number;
  currency: string;
  billing_interval: 'month' | 'year';
  features: Record<string, number | boolean>;
  is_active: boolean;
  is_public: boolean;
  sort_order: number;
  translations: Record<string, { name: string; description: string | null }>;
  live_subscriptions: number;
}
export interface SubscriptionRow {
  id: string;
  business_id: string;
  business_name: string;
  plan_code: string;
  plan_name: string;
  status: string;
  current_period_start: string;
  current_period_end: string;
  cancel_at_period_end: boolean;
  provider: string;
  pending_amount: number;
}
export interface PlanRequestRow {
  id: string;
  business_name: string;
  business_email: string | null;
  business_phone: string | null;
  plan_name: string;
  price: number;
  currency: string;
  billing_interval: 'month' | 'year';
  note: string | null;
  status: string;
  review_note: string | null;
  created_at: string;
  requested_by_email: string | null;
  current_plan: string | null;
}
export interface PaymentRow {
  id: string;
  payer: string | null;
  purpose: string;
  amount: number;
  currency: string;
  status: string;
  provider: string;
  provider_payment_id: string | null;
  paid_at: string | null;
  notes: string | null;
  created_at: string;
  invoice: { id: string; invoice_number: string; issued_at: string; status: string } | null;
}
