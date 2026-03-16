'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { ArrowLeft, Pencil } from 'lucide-react'
import type { Customer, Deal, Activity } from '@/lib/supabase'

const STAGES = ['lead', 'prospect', 'qualified', 'customer', 'churned'] as const
type Stage = typeof STAGES[number]

export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [deals, setDeals] = useState<Deal[]>([])
  const [activities, setActivities] = useState<Activity[]>([])
  const [loading, setLoading] = useState(true)
  const [editOpen, setEditOpen] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', phone: '', company: '', stage: 'lead' as Stage, notes: '' })
  const [saving, setSaving] = useState(false)

  const fetchAll = () => {
    setLoading(true)
    Promise.all([
      fetch(`/api/customers/${id}`).then(r => r.json()),
      fetch(`/api/deals`).then(r => r.json()),
      fetch(`/api/activities?customer_id=${id}`).then(r => r.json()),
    ]).then(([c, d, a]) => {
      const cust = c.data ?? null
      setCustomer(cust)
      if (cust) {
        setForm({
          name: cust.name,
          email: cust.email,
          phone: cust.phone ?? '',
          company: cust.company ?? '',
          stage: cust.stage,
          notes: cust.notes ?? '',
        })
      }
      setDeals((d.data ?? []).filter((deal: Deal) => deal.customer_id === id))
      setActivities(a.data ?? [])
      setLoading(false)
    }).catch(() => setLoading(false))
  }

  useEffect(() => { fetchAll() }, [id])

  const handleSave = async () => {
    setSaving(true)
    await fetch(`/api/customers/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    setSaving(false)
    setEditOpen(false)
    fetchAll()
  }

  if (loading) return <div className="text-muted-foreground">Loading...</div>
  if (!customer) return <div className="text-muted-foreground">Customer not found.</div>

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-2xl font-bold text-foreground">{customer.name}</h1>
        <Badge>{customer.stage}</Badge>
        <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
          <Pencil className="h-3 w-3 mr-1" />
          Edit
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle className="text-base">Contact Info</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div><span className="text-muted-foreground">Email: </span>{customer.email}</div>
            <div><span className="text-muted-foreground">Phone: </span>{customer.phone ?? '—'}</div>
            <div><span className="text-muted-foreground">Company: </span>{customer.company ?? '—'}</div>
            {customer.notes && <div><span className="text-muted-foreground">Notes: </span>{customer.notes}</div>}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Deals ({deals.length})</CardTitle></CardHeader>
        <CardContent>
          {deals.length === 0 ? (
            <p className="text-muted-foreground text-sm">No deals yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Value</TableHead>
                  <TableHead>Stage</TableHead>
                  <TableHead>Close Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {deals.map(d => (
                  <TableRow key={d.id}>
                    <TableCell className="font-medium">{d.title}</TableCell>
                    <TableCell>${Number(d.value).toLocaleString()}</TableCell>
                    <TableCell><Badge variant="outline">{d.stage}</Badge></TableCell>
                    <TableCell>{d.close_date ? new Date(d.close_date).toLocaleDateString() : '—'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Activities ({activities.length})</CardTitle></CardHeader>
        <CardContent>
          {activities.length === 0 ? (
            <p className="text-muted-foreground text-sm">No activities yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {activities.map(a => (
                  <TableRow key={a.id}>
                    <TableCell><Badge variant="secondary">{a.type}</Badge></TableCell>
                    <TableCell>{a.title}</TableCell>
                    <TableCell>{new Date(a.activity_date).toLocaleDateString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Customer</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1">
              <Label htmlFor="e-name">Name</Label>
              <Input id="e-name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="e-email">Email</Label>
              <Input id="e-email" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="e-phone">Phone</Label>
              <Input id="e-phone" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="e-company">Company</Label>
              <Input id="e-company" value={form.company} onChange={e => setForm(f => ({ ...f, company: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="e-stage">Stage</Label>
              <select
                id="e-stage"
                value={form.stage}
                onChange={e => setForm(f => ({ ...f, stage: e.target.value as Stage }))}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                {STAGES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="e-notes">Notes</Label>
              <Input id="e-notes" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
