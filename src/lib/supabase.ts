import { createClient, SupabaseClient } from '@supabase/supabase-js'

let _supabase: SupabaseClient | null = null

export function getSupabase(): SupabaseClient {
  if (!_supabase) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://placeholder.supabase.co'
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? 'placeholder'
    _supabase = createClient(url, key)
  }
  return _supabase
}

// Convenience export
export const supabase = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    return (getSupabase() as unknown as Record<string | symbol, unknown>)[prop]
  },
})

export type Customer = {
  id: string
  name: string
  email: string
  phone: string | null
  company: string | null
  stage: 'lead' | 'prospect' | 'qualified' | 'customer' | 'churned'
  notes: string | null
  created_at: string
  updated_at: string
}

export type Deal = {
  id: string
  title: string
  customer_id: string
  value: number
  stage: 'prospecting' | 'proposal' | 'negotiation' | 'won' | 'lost'
  close_date: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export type Activity = {
  id: string
  type: 'call' | 'email' | 'meeting' | 'note'
  title: string
  description: string | null
  customer_id: string
  deal_id: string | null
  activity_date: string
  created_at: string
}
