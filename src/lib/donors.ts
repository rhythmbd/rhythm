import type { PostgrestError } from "@supabase/supabase-js";
import { fourMonthCutoff, localTodayISO, normalizeSearchDigits, pageRange } from "./donor-utils";
import { supabase } from "./supabase";

export interface DonorRow {
  id: number;
  source_row: number;
  donor_name: string;
  blood_group: string;
  donation_count: number | null;
  donation_count_raw: string;
  last_donation_date: string | null;
  last_donation_date_raw: string;
  phone_no: string;
  address: string;
  category: string;
  call_date: string | null;
  call_date_raw: string;
  note: string;
}

export interface DonorFilters {
  phone: string;
  bloodGroup: string;
  category: string;
  minimumDonationCount: string;
  lastDonationFrom: string;
  lastDonationTo: string;
  callDateFrom: string;
  callDateTo: string;
  fourMonthsComplete: boolean;
}

export interface DonorUpdate {
  donation_count?: number | null;
  donation_count_raw?: string;
  last_donation_date?: string | null;
  last_donation_date_raw?: string;
  address?: string;
  category?: string;
  call_date?: string;
  call_date_raw?: string;
  note?: string;
}

const PAGE_SIZE = 10;
const DONOR_COLUMNS = [
  "id",
  "source_row",
  "donor_name",
  "blood_group",
  "donation_count",
  "donation_count_raw",
  "last_donation_date",
  "last_donation_date_raw",
  "phone_no",
  "address",
  "category",
  "call_date",
  "call_date_raw",
  "note",
].join(",");

export async function fetchDonors(
  filters: DonorFilters,
  page: number,
  signal?: AbortSignal,
): Promise<{ rows: DonorRow[]; total: number }> {
  let query = supabase.from("donors").select(DONOR_COLUMNS, { count: "exact" });

  const phoneDigits = normalizeSearchDigits(filters.phone);
  if (phoneDigits) query = query.ilike("phone_digits", `%${phoneDigits}%`);
  if (filters.bloodGroup) query = query.eq("blood_group", filters.bloodGroup);
  if (filters.category !== "") query = query.eq("category", filters.category);

  const minimumCount = filters.minimumDonationCount.trim();
  if (minimumCount && /^\d+$/.test(minimumCount)) {
    query = query.gte("donation_count", Number(minimumCount));
  }
  if (filters.lastDonationFrom) query = query.gte("last_donation_date", filters.lastDonationFrom);
  if (filters.lastDonationTo) query = query.lte("last_donation_date", filters.lastDonationTo);
  if (filters.callDateFrom) query = query.gte("call_date", filters.callDateFrom);
  if (filters.callDateTo) query = query.lte("call_date", filters.callDateTo);
  if (filters.fourMonthsComplete) {
    query = query.lte("last_donation_date", fourMonthCutoff(localTodayISO()));
  }

  const { from, to } = pageRange(page, PAGE_SIZE);
  query = query.order("source_row", { ascending: true }).order("id", { ascending: true }).range(from, to);
  if (signal) query = query.abortSignal(signal);

  const { data, error, count } = await query;
  if (error) throw error as PostgrestError;
  return { rows: (data ?? []) as unknown as DonorRow[], total: count ?? 0 };
}

export async function updateDonor(id: number, update: DonorUpdate): Promise<void> {
  const { data, error } = await supabase.from("donors").update(update).eq("id", id).select("id");
  if (error) throw error;
  if (!data?.length) {
    throw new Error("No donor row was updated. Confirm this admin account is authorized, then reload and try again.");
  }
}
