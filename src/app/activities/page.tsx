'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { MoreHorizontal, Plus } from 'lucide-react'
import type { Customer, Deal, Activity } from '@/lib/supabase'

const TYPES = ['call', 'email', 'meeting', 'note'] as const
type ActivityType = typeof TYPES[number]

const typeVariant: Record<ActivityType, 'default' | 'secondary' | 'outline' | 'destructive'> = {
  call: 'default',
  email: 'secondary',
  meeting: 'outline',
  note: 'secondary',
}

const emptyForm = {
  type: 'call' as ActivityType,
  title: '',
  description: '',
  customer_id: '',
  deal_id: '',
  activity_date: new Date().toISOString().split('T')[0],
}

export default function ActivitiesPage() {
  const [activities, setActivities] = useState<Activity[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [deals, setDeals] = useState<Deal[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Activity | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [filterType, setFilterType] = useState('')
  const [filterCustomer, setFilterCustomer] = useState('')

  const fetchData = () => {
    setLoading(true)
    Promise.all([
      fetch('/api/activities').then(r => r.json()),
      fetch('/api/customers').then(r => r.json()),
      fetch('/api/deals').then(r => r.json()),
    ]).then(([a, c, d]) => {
      setActivities(a.data ?? [])
      setCustomers(c.data ?? [])
      setDeals(d.data ?? [])
      setLoading(false)
    }).catch(() => setLoading(false))
  }

  useEffect(() => { fetchData() }, [])

  const customerName = (id: string) => customers.find(c => c.id === id)?.name ?? id
  const dealTitle = (id: string | null) => id ? (deals.find(d => d.id === id)?.title ?? id) : '—'

  const filtered = activities.filter(a => {
    if (filterType && a.type !== filterType) return false
    if (filterCustomer && a.customer_id !== filterCustomer) return false
    return true
  })

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const openEdit = (a: Activity) => {
    setEditing(a)
    setForm({
      type: a.type,
      title: a.title,
      description: a.description ?? '',
      customer_id: a.customer_id,
      deal_id: a.deal_id ?? '',
      activity_date: a.activity_date.split('T')[0],
    })
    setDialogOpen(true)
  }

  const handleSave = async () => {
    setSaving(true)
    const payload = { ...form, deal_id: form.deal_id || null }
    try {
      if (editing) {
        await fetch(`/api/activities/${editing.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      } else {
        await fetch('/api/activities', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      }
      setDialogOpen(false)
      fetchData()
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this activity?')) return
    await fetch(`/api/activities/${id}`, { method: 'DELETE' })
    fetchData()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Activities</h1>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4 mr-2" />
          Log Activity
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap gap-3">
            <select
              value={filterType}
              onChange={e => setFilterType(e.target.value)}
              className="h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="">All Types</option>
              {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
            <select
              value={filterCustomer}
              onChange={e => setFilterCustomer(e.target.value)}
              className="h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="">All Customers</option>
              {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading...</p>
          ) : filtered.length === 0 ? (
            <p className="text-sm text-muted-foreground">No activities found.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Deal</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="w-12"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map(a => (
                  <TableRow key={a.id}>
                    <TableCell>
                      <Badge variant={typeVariant[a.type]}>{a.type}</Badge>
                    </TableCell>
                    <TableCell className="font-medium">{a.title}</TableCell>
                    <TableCell>{customerName(a.customer_id)}</TableCell>
                    <TableCell>{dealTitle(a.deal_id)}</TableCell>
                    <TableCell>{new Date(a.activity_date).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => openEdit(a)}>Edit</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDelete(a.id)} className="text-destructive focus:text-destructive">Delete</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Activity' : 'Log Activity'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1">
              <Label htmlFor="a-type">Type</Label>
              <select
                id="a-type"
                value={form.type}
                onChange={e => setForm(f => ({ ...f, type: e.target.value as ActivityType }))}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="a-title">Title *</Label>
              <Input id="a-title" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="a-desc">Description</Label>
              <Input id="a-desc" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="a-customer">Customer *</Label>
              <select
                id="a-customer"
                value={form.customer_id}
                onChange={e => setForm(f => ({ ...f, customer_id: e.target.value }))}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <option value="">Select customer...</option>
                {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="a-deal">Deal (optional)</Label>
              <select
                id="a-deal"
                value={form.deal_id}
                onChange={e => setForm(f => ({ ...f, deal_id: e.target.value }))}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <option value="">None</option>
                {deals.filter(d => !form.customer_id || d.customer_id === form.customer_id).map(d => (
                  <option key={d.id} value={d.id}>{d.title}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="a-date">Date</Label>
              <Input id="a-date" type="date" value={form.activity_date} onChange={e => setForm(f => ({ ...f, activity_date: e.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving || !form.title || !form.customer_id}>
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
