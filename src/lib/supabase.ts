import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://ggnpfrcmsqdcfqbiihqb.supabase.co';
const SUPABASE_KEY = 'sb_publishable_o4U_ui8rOW407Fk_B1r0bA_6bpERcjG';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

export interface UserRow {
  id: string;
  email: string;
  full_name: string;
  credits: number;
  is_blocked: boolean;
  created_at: string;
}

export interface PaymentRow {
  id: string;
  user_email: string | null;
  plan_name: string | null;
  amount_uzs: number | null;
  credits_amount: number | null;
  receipt_url: string | null;
  status: string;
  created_at: string;
}

export interface VideoRow {
  id: string;
  user_email: string | null;
  prompt: string | null;
  video_url: string | null;
  status: string;
  created_at: string;
}

export interface NotificationRow {
  id: string;
  title: string;
  message: string;
  user_email: string | null;
  is_all: boolean;
  created_at: string;
}

export interface SettingsRow {
  id: number;
  card_number: string;
  card_holder: string;
  support_username: string;
}

export function formatUzs(value: number | null | undefined): string {
  const n = Number(value ?? 0);
  return n.toLocaleString('ru-RU').replace(/,/g, ' ') + " so'm";
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '-';
  const d = new Date(iso);
  return d.toLocaleDateString('uz-UZ', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function isToday(iso: string | null | undefined): boolean {
  if (!iso) return false;
  const d = new Date(iso);
  const now = new Date();
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
}
