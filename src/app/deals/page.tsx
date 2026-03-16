'use client'

import { useEffect, useState } from 'react'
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { MoreHorizontal, Plus } from 'lucide-react'
import type { Customer, Deal } from '@/lib/supabase'

const STAGES = ['prospecting', 'proposal', 'negotiation', 'won', 'lost'] as const
type DealStage = typeof STAGES[number]

const stageVariant: Record<DealStage, 'default' | 'secondary' | 'outline' | 'destructive'> = {
  prospecting: 'secondary',
  proposal: 'outline',
  negotiation: 'outline',
  won: 'default',
  lost: 'destructive',
}

const emptyForm = {
  title: '',
  customer_id: '',
  value: '',
  stage: 'prospecting' as DealStage,
  close_date: '',
  notes: '',
}

export default function DealsPage() {
  const [deals, setDeals] = useState<Deal[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Deal | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)

  const fetchData = () => {
    setLoading(true)
    Promise.all([
      fetch('/api/deals').then(r => r.json()),
      fetch('/api/customers').then(r => r.json()),
    ]).then(([d, c]) => {
      setDeals(d.data ?? [])
      setCustomers(c.data ?? [])
      setLoading(false)
    }).catch(() => setLoading(false))
  }

  useEffect(() => { fetchData() }, [])

  const customerName = (id: string) => customers.find(c => c.id === id)?.name ?? id

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const openEdit = (d: Deal) => {
    setEditing(d)
    setForm({
      title: d.title,
      customer_id: d.customer_id,
      value: String(d.value),
      stage: d.stage,
      close_date: d.close_date ?? '',
      notes: d.notes ?? '',
    })
    setDialogOpen(true)
  }

  const handleSave = async () => {
    setSaving(true)
    const payload = { ...form, value: Number(form.value) }
    try {
      if (editing) {
        await fetch(`/api/deals/${editing.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      } else {
        await fetch('/api/deals', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      }
      setDialogOpen(false)
      fetchData()
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this deal?')) return
    await fetch(`/api/deals/${id}`, { method: 'DELETE' })
    fetchData()
  }

  // Group by stage for pipeline view
  const byStage = STAGES.reduce((acc, s) => {
    acc[s] = deals.filter(d => d.stage === s)
    return acc
  }, {} as Record<DealStage, Deal[]>)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Deals</h1>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4 mr-2" />
          Add Deal
        </Button>
      </div>

      {/* Pipeline view */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {STAGES.map(stage => (
          <div key={stage} className="space-y-2">
            <div className="flex items-center justify-between px-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{stage}</span>
              <Badge variant="secondary" className="text-xs">{byStage[stage].length}</Badge>
            </div>
            <div className="space-y-2">
              {byStage[stage].map(d => (
                <Card key={d.id} className="cursor-pointer hover:shadow-md transition-shadow">
                  <CardContent className="p-3 space-y-1">
                    <p className="text-sm font-medium leading-tight">{d.title}</p>
                    <p className="text-xs text-muted-foreground">{customerName(d.customer_id)}</p>
                    <p className="text-xs font-semibold">${Number(d.value).toLocaleString()}</p>
                    <div className="flex justify-end gap-1 pt-1">
                      <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => openEdit(d)}>
                        <MoreHorizontal className="h-3 w-3" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {byStage[stage].length === 0 && (
                <div className="border border-dashed border-border rounded-md p-4 text-center text-xs text-muted-foreground">
                  None
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Table view */}
      <Card>
        <CardHeader><CardTitle>All Deals</CardTitle></CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading...</p>
          ) : deals.length === 0 ? (
            <p className="text-sm text-muted-foreground">No deals yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Value</TableHead>
                  <TableHead>Stage</TableHead>
                  <TableHead>Close Date</TableHead>
                  <TableHead className="w-12"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {deals.map(d => (
                  <TableRow key={d.id}>
                    <TableCell className="font-medium">{d.title}</TableCell>
                    <TableCell>{customerName(d.customer_id)}</TableCell>
                    <TableCell>${Number(d.value).toLocaleString()}</TableCell>
                    <TableCell><Badge variant={stageVariant[d.stage]}>{d.stage}</Badge></TableCell>
                    <TableCell>{d.close_date ? new Date(d.close_date).toLocaleDateString() : '—'}</TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => openEdit(d)}>Edit</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDelete(d.id)} className="text-destructive focus:text-destructive">Delete</DropdownMenuItem>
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
            <DialogTitle>{editing ? 'Edit Deal' : 'Add Deal'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1">
              <Label htmlFor="d-title">Title *</Label>
              <Input id="d-title" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="d-customer">Customer *</Label>
              <select
                id="d-customer"
                value={form.customer_id}
                onChange={e => setForm(f => ({ ...f, customer_id: e.target.value }))}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <option value="">Select customer...</option>
                {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="d-value">Value ($)</Label>
              <Input id="d-value" type="number" value={form.value} onChange={e => setForm(f => ({ ...f, value: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="d-stage">Stage</Label>
              <select
                id="d-stage"
                value={form.stage}
                onChange={e => setForm(f => ({ ...f, stage: e.target.value as DealStage }))}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                {STAGES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="d-close">Close Date</Label>
              <Input id="d-close" type="date" value={form.close_date} onChange={e => setForm(f => ({ ...f, close_date: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="d-notes">Notes</Label>
              <Input id="d-notes" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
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
