'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { toast } from 'react-toastify'
import { getPaymentMethodLabel } from '@/lib/payment-methods'
import type { OrderStatus, PaymentStatus } from '@prisma/client'
import { BrandIcon } from '@/components/ui/brand-icon'

interface OrderItem {
  id: string
  name: string
  price: number
  quantity: number
  size: string
  color: string
  image?: string | null
  variantId?: string | null
  variantSku?: string | null
}

interface Order {
  id: string
  amount: number
  status: OrderStatus
  payment: boolean
  paymentStatus: PaymentStatus
  paymentMethod: string
  createdAt: string
  updatedAt: string
  addressSnapshot: unknown
  couponCode?: string | null
  discountAmount?: number | null
  internalNotes: string
  courier?: string | null
  trackingNumber?: string | null
  shippedAt?: string | null
  deliveredAt?: string | null
  cancelReason?: string | null
  refundReason?: string | null
  items: OrderItem[]
  user: { name: string; email: string }
}

interface OrderStats {
  status: OrderStatus
  count: number
  total: number
}

interface Props {
  orders: Order[]
  total: number
  page: number
  limit: number
  stats: OrderStats[]
}

const STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: 'Pendiente',
  PROCESSING: 'Preparando',
  SHIPPED: 'Enviado',
  DELIVERED: 'Entregado',
  CANCELLED: 'Cancelado',
}

const STATUS_COLORS: Record<OrderStatus, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  PROCESSING: 'bg-blue-100 text-blue-800',
  SHIPPED: 'bg-green-100 text-green-800',
  DELIVERED: 'bg-purple-100 text-purple-800',
  CANCELLED: 'bg-red-100 text-red-800',
}

const ALL_STATUSES: OrderStatus[] = ['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED']

const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: 'Pendiente',
  PAID: 'Pagado',
  FAILED: 'Fallido',
  REFUNDED: 'Reembolsado',
}

const PAYMENT_STATUS_COLORS: Record<PaymentStatus, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  PAID: 'bg-green-100 text-green-800',
  FAILED: 'bg-red-100 text-red-800',
  REFUNDED: 'bg-purple-100 text-purple-800',
}

function csvCell(value: string | number) {
  return `"${String(value).replace(/"/g, '""')}"`
}

export function AdminOrderList({ orders, total, page, limit, stats }: Props) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const currentStatus = searchParams.get('status') as OrderStatus | null
  const currentSearch = searchParams.get('search') || ''
  const currentPaymentStatus = searchParams.get('paymentStatus') || ''
  const [expanded, setExpanded] = useState<string | null>(null)
  const [updating, setUpdating] = useState<string | null>(null)
  const [selectedOrders, setSelectedOrders] = useState<Set<string>>(new Set())
  const [showFilters, setShowFilters] = useState(false)
  const [searchInput, setSearchInput] = useState(currentSearch)
  const [dateFrom, setDateFrom] = useState(searchParams.get('dateFrom') || '')
  const [dateTo, setDateTo] = useState(searchParams.get('dateTo') || '')
  const [notesDrafts, setNotesDrafts] = useState<Record<string, string>>(
    Object.fromEntries(orders.map((order) => [order.id, order.internalNotes || ''])),
  )
  const [shippingDrafts, setShippingDrafts] = useState<
    Record<string, { courier: string; trackingNumber: string }>
  >(
    Object.fromEntries(
      orders.map((order) => [
        order.id,
        { courier: order.courier || '', trackingNumber: order.trackingNumber || '' },
      ]),
    ),
  )
  const [emailing, setEmailing] = useState<string | null>(null)
  const totalPages = Math.ceil(total / limit)

  const setStatus = async (orderId: string, status: OrderStatus) => {
    setUpdating(orderId)
    try {
      const response = await fetch(`/api/orders/${orderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      const data = await response.json()
      if (!response.ok || !data.success) throw new Error(data.message ?? 'Error al actualizar')
      toast.success('Estado actualizado')
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Error al actualizar')
    } finally {
      setUpdating(null)
    }
  }

  const setBulkStatus = async (status: OrderStatus) => {
    if (selectedOrders.size === 0) {
      toast.error('Selecciona al menos una orden')
      return
    }
    if (!confirm(`¿Cambiar ${selectedOrders.size} orden(es) a ${STATUS_LABELS[status]}?`)) return

    await Promise.all(Array.from(selectedOrders).map((id) => setStatus(id, status)))
    setSelectedOrders(new Set())
  }

  const saveNotes = async (orderId: string) => {
    setUpdating(orderId)
    try {
      const response = await fetch(`/api/orders/${orderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ internalNotes: notesDrafts[orderId] ?? '' }),
      })
      const data = await response.json()
      if (!response.ok || !data.success) throw new Error(data.message ?? 'Error al guardar notas')
      toast.success('Notas guardadas')
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Error al guardar notas')
    } finally {
      setUpdating(null)
    }
  }

  const saveShipping = async (orderId: string) => {
    setUpdating(orderId)
    try {
      const response = await fetch(`/api/orders/${orderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(shippingDrafts[orderId] ?? {}),
      })
      const data = await response.json()
      if (!response.ok || !data.success) throw new Error(data.message ?? 'Error al guardar envío')
      toast.success('Datos de envío guardados')
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Error al guardar envío')
    } finally {
      setUpdating(null)
    }
  }

  const setPaymentStatus = async (orderId: string, paymentStatus: PaymentStatus) => {
    setUpdating(orderId)
    try {
      const response = await fetch(`/api/orders/${orderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentStatus }),
      })
      const data = await response.json()
      if (!response.ok || !data.success) throw new Error(data.message ?? 'Error al actualizar pago')
      toast.success('Estado de pago actualizado')
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Error al actualizar pago')
    } finally {
      setUpdating(null)
    }
  }

  const resendEmail = async (orderId: string, type: 'confirmation' | 'status') => {
    setEmailing(`${orderId}:${type}`)
    try {
      const response = await fetch(`/api/orders/${orderId}/resend-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type }),
      })
      const data = await response.json()
      if (!response.ok || !data.success) throw new Error(data.message ?? 'No se pudo reenviar')
      toast.success('Email reenviado')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Error al reenviar email')
    } finally {
      setEmailing(null)
    }
  }

  const toggleSelectOrder = (orderId: string) => {
    setSelectedOrders((current) => {
      const next = new Set(current)
      if (next.has(orderId)) next.delete(orderId)
      else next.add(orderId)
      return next
    })
  }

  const toggleSelectAll = () => {
    setSelectedOrders((current) => {
      if (current.size === orders.length) return new Set()
      return new Set(orders.map((order) => order.id))
    })
  }

  const exportToCSV = () => {
    const headers = [
      'ID',
      'Fecha',
      'Cliente',
      'Email',
      'Monto',
      'Estado',
      'Pago',
      'Método de pago',
      'Cupón',
      'Descuento',
      'Productos',
      'Notas internas',
    ]
    const rows = orders.map((order) => [
      order.id,
      new Date(order.createdAt).toLocaleDateString('es-CL'),
      order.user.name,
      order.user.email,
      order.amount,
      STATUS_LABELS[order.status],
      PAYMENT_STATUS_LABELS[order.paymentStatus],
      order.paymentMethod,
      order.couponCode || '',
      order.discountAmount || 0,
      order.items
        .map(
          (item) =>
            `${item.name} x${item.quantity} talla:${item.size} color:${item.color || '-'} sku:${item.variantSku || '-'}`,
        )
        .join(' | '),
      order.internalNotes || '',
    ])
    const csv = [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `ordenes-${new Date().toISOString().split('T')[0]}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const applyFilters = () => {
    const params = new URLSearchParams()
    if (currentStatus) params.set('status', currentStatus)
    if (searchInput) params.set('search', searchInput)
    if (dateFrom) params.set('dateFrom', dateFrom)
    if (dateTo) params.set('dateTo', dateTo)
    if (currentPaymentStatus) params.set('paymentStatus', currentPaymentStatus)
    router.push(`/admin/orders?${params.toString()}`)
  }

  const setPaymentFilter = (value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value) params.set('paymentStatus', value)
    else params.delete('paymentStatus')
    params.delete('page')
    router.push(`/admin/orders?${params.toString()}`)
  }

  const totalRevenue = stats.reduce((sum, stat) => sum + stat.total, 0)
  const paidOrders = orders.filter(
    (order) => order.paymentStatus === 'PAID' || order.payment,
  ).length

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border bg-white p-4">
          <p className="text-sm text-gray-500">Total órdenes</p>
          <p className="text-2xl font-bold">{total}</p>
        </div>
        <div className="rounded-xl border bg-white p-4">
          <p className="text-sm text-gray-500">Ingresos filtrados</p>
          <p className="text-2xl font-bold">${totalRevenue.toLocaleString('es-CL')}</p>
        </div>
        <div className="rounded-xl border bg-white p-4">
          <p className="text-sm text-gray-500">Órdenes pagadas</p>
          <p className="text-2xl font-bold">
            {paidOrders} <span className="text-sm text-gray-500">/ {orders.length}</span>
          </p>
        </div>
        <div className="rounded-xl border bg-white p-4">
          <p className="text-sm text-gray-500">Promedio por orden</p>
          <p className="text-2xl font-bold">
            ${total > 0 ? Math.round(totalRevenue / total).toLocaleString('es-CL') : 0}
          </p>
        </div>
      </div>

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setShowFilters((value) => !value)}
            className="rounded-lg border px-4 py-2 text-sm transition-colors hover:bg-gray-100"
          >
            <span className="inline-flex items-center gap-2">
              <BrandIcon name={showFilters ? 'x' : 'filter'} className="h-4 w-4" />
              {showFilters ? 'Ocultar filtros' : 'Filtros'}
            </span>
          </button>
          <button
            onClick={exportToCSV}
            className="rounded-lg border px-4 py-2 text-sm transition-colors hover:bg-gray-100"
          >
            <span className="inline-flex items-center gap-2">
              <BrandIcon name="download" className="h-4 w-4" />
              Exportar CSV
            </span>
          </button>
        </div>
        {selectedOrders.size > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-gray-600">{selectedOrders.size} seleccionadas</span>
            <select
              className="rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black"
              defaultValue=""
              onChange={(event) => {
                if (event.target.value) void setBulkStatus(event.target.value as OrderStatus)
                event.target.value = ''
              }}
            >
              <option value="" disabled>
                Cambiar estado...
              </option>
              {ALL_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {STATUS_LABELS[status]}
                </option>
              ))}
            </select>
            <button
              onClick={() => setSelectedOrders(new Set())}
              className="text-sm text-red-600 hover:text-red-800"
            >
              Limpiar
            </button>
          </div>
        )}
      </div>

      {showFilters && (
        <div className="space-y-3 rounded-xl border bg-white p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="text"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="ID, nombre, email..."
              className="rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black"
            />
            <input
              type="date"
              value={dateFrom}
              onChange={(event) => setDateFrom(event.target.value)}
              className="rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black"
            />
            <input
              type="date"
              value={dateTo}
              onChange={(event) => setDateTo(event.target.value)}
              className="rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black"
            />
            <select
              value={currentPaymentStatus}
              onChange={(event) => setPaymentFilter(event.target.value)}
              className="rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black"
            >
              <option value="">Todos los pagos</option>
              <option value="paid">Pagado</option>
              <option value="pending">Pendiente</option>
              <option value="failed">Fallido</option>
              <option value="refunded">Reembolsado</option>
            </select>
          </div>
          <div className="flex gap-2">
            <button
              onClick={applyFilters}
              className="rounded-lg bg-black px-4 py-2 text-sm text-white transition-colors hover:bg-gray-800"
            >
              Aplicar filtros
            </button>
            <button
              onClick={() => router.push('/admin/orders')}
              className="rounded-lg border px-4 py-2 text-sm transition-colors hover:bg-gray-100"
            >
              Limpiar filtros
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Link
          href="/admin/orders"
          className={`rounded-lg border px-3 py-1 text-sm transition-colors ${
            !currentStatus ? 'border-gray-800 bg-gray-800 text-white' : 'hover:bg-gray-100'
          }`}
        >
          Todas ({total})
        </Link>
        {ALL_STATUSES.map((status) => {
          const stat = stats.find((item) => item.status === status)
          return (
            <Link
              key={status}
              href={`/admin/orders?status=${status}`}
              className={`rounded-lg border px-3 py-1 text-sm transition-colors ${
                currentStatus === status ? STATUS_COLORS[status] : 'hover:bg-gray-100'
              }`}
            >
              {STATUS_LABELS[status]} ({stat?.count || 0})
            </Link>
          )
        })}
      </div>

      <div className="space-y-3">
        {orders.length > 0 && (
          <label className="flex items-center gap-2 text-sm text-gray-600">
            <input
              type="checkbox"
              checked={selectedOrders.size === orders.length && orders.length > 0}
              onChange={toggleSelectAll}
            />
            Seleccionar todas
          </label>
        )}

        {orders.map((order) => {
          const address = order.addressSnapshot as Record<string, string> | null
          const isSelected = selectedOrders.has(order.id)
          return (
            <div
              key={order.id}
              className={`ui-card overflow-hidden transition-all ${
                isSelected ? 'ring-2 ring-black' : ''
              }`}
            >
              <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => toggleSelectOrder(order.id)}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium text-sm">#{order.id.slice(-8).toUpperCase()}</p>
                    {order.couponCode && (
                      <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs text-orange-800">
                        {order.couponCode}
                      </span>
                    )}
                  </div>
                  <p className="truncate text-sm text-gray-600">
                    {order.user.name} — {order.user.email}
                  </p>
                  <p className="text-xs text-gray-400">
                    {new Date(order.createdAt).toLocaleString('es-CL')}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <p className="font-semibold">${order.amount.toLocaleString('es-CL')}</p>
                  <span
                    className={`rounded-full px-2 py-1 text-xs font-medium ${STATUS_COLORS[order.status]}`}
                  >
                    {STATUS_LABELS[order.status]}
                  </span>
                  <select
                    value={order.status}
                    disabled={updating === order.id}
                    onChange={(event) =>
                      void setStatus(order.id, event.target.value as OrderStatus)
                    }
                    className="rounded-lg border px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-black disabled:opacity-50"
                  >
                    {ALL_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {STATUS_LABELS[status]}
                      </option>
                    ))}
                  </select>
                  <span
                    className={`rounded-full px-2 py-1 text-xs font-medium ${PAYMENT_STATUS_COLORS[order.paymentStatus]}`}
                  >
                    {PAYMENT_STATUS_LABELS[order.paymentStatus]}
                  </span>
                  <button
                    onClick={() => setExpanded(expanded === order.id ? null : order.id)}
                    className="text-sm text-gray-500 transition-colors hover:text-black"
                  >
                    {expanded === order.id ? 'Ocultar' : 'Ver'}
                  </button>
                </div>
              </div>

              {expanded === order.id && (
                <div className="space-y-4 border-t bg-gray-50 p-4">
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                    <div className="rounded-lg bg-white p-3 text-sm">
                      <p className="mb-2 font-medium">Pago</p>
                      <p className="text-gray-600">
                        Método: {getPaymentMethodLabel(order.paymentMethod)}
                      </p>
                      <p className="text-gray-600">
                        Estado: {PAYMENT_STATUS_LABELS[order.paymentStatus]}
                      </p>
                      <select
                        value={order.paymentStatus}
                        disabled={updating === order.id}
                        onChange={(event) =>
                          void setPaymentStatus(order.id, event.target.value as PaymentStatus)
                        }
                        className="mt-2 w-full rounded-lg border px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-black disabled:opacity-50"
                      >
                        {Object.entries(PAYMENT_STATUS_LABELS).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                      {order.discountAmount ? (
                        <p className="text-gray-600">
                          Descuento: ${order.discountAmount.toLocaleString('es-CL')}
                        </p>
                      ) : null}
                    </div>
                    {address && (
                      <div className="rounded-lg bg-white p-3 text-sm">
                        <p className="mb-2 font-medium">Dirección de envío</p>
                        <p className="text-gray-600">
                          {address.firstname} {address.lastname}
                        </p>
                        <p className="text-gray-600">
                          {address.street}, {address.city}
                        </p>
                        {address.phone && (
                          <p className="text-gray-600">Teléfono: {address.phone}</p>
                        )}
                      </div>
                    )}
                    <div className="rounded-lg bg-white p-3 text-sm">
                      <p className="mb-2 font-medium">Timeline</p>
                      <p className="text-gray-600">
                        Creada: {new Date(order.createdAt).toLocaleString('es-CL')}
                      </p>
                      <p className="text-gray-600">
                        Última actualización: {new Date(order.updatedAt).toLocaleString('es-CL')}
                      </p>
                      {order.shippedAt && (
                        <p className="text-gray-600">
                          Enviada: {new Date(order.shippedAt).toLocaleString('es-CL')}
                        </p>
                      )}
                      {order.deliveredAt && (
                        <p className="text-gray-600">
                          Entregada: {new Date(order.deliveredAt).toLocaleString('es-CL')}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px_240px]">
                    <div className="rounded-lg bg-white p-3 text-sm">
                      <label className="mb-2 block font-medium" htmlFor={`notes-${order.id}`}>
                        Notas internas
                      </label>
                      <textarea
                        id={`notes-${order.id}`}
                        value={notesDrafts[order.id] ?? ''}
                        onChange={(event) =>
                          setNotesDrafts((current) => ({
                            ...current,
                            [order.id]: event.target.value,
                          }))
                        }
                        rows={4}
                        className="w-full resize-none rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black"
                        placeholder="Notas visibles solo para el equipo admin..."
                      />
                      <button
                        type="button"
                        disabled={updating === order.id}
                        onClick={() => void saveNotes(order.id)}
                        className="mt-2 rounded-lg bg-black px-3 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:bg-gray-400"
                      >
                        Guardar notas
                      </button>
                    </div>
                    <div className="rounded-lg bg-white p-3 text-sm">
                      <p className="mb-2 font-medium">Envío</p>
                      <div className="space-y-2">
                        <input
                          value={shippingDrafts[order.id]?.courier ?? ''}
                          onChange={(event) =>
                            setShippingDrafts((current) => ({
                              ...current,
                              [order.id]: {
                                courier: event.target.value,
                                trackingNumber: current[order.id]?.trackingNumber ?? '',
                              },
                            }))
                          }
                          className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black"
                          placeholder="Courier"
                        />
                        <input
                          value={shippingDrafts[order.id]?.trackingNumber ?? ''}
                          onChange={(event) =>
                            setShippingDrafts((current) => ({
                              ...current,
                              [order.id]: {
                                courier: current[order.id]?.courier ?? '',
                                trackingNumber: event.target.value,
                              },
                            }))
                          }
                          className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black"
                          placeholder="Número de seguimiento"
                        />
                        <button
                          type="button"
                          disabled={updating === order.id}
                          onClick={() => void saveShipping(order.id)}
                          className="w-full rounded-lg border px-3 py-2 text-left text-sm hover:bg-gray-50 disabled:opacity-50"
                        >
                          Guardar envío
                        </button>
                      </div>
                    </div>
                    <div className="rounded-lg bg-white p-3 text-sm">
                      <p className="mb-2 font-medium">Emails</p>
                      <div className="flex flex-col gap-2">
                        <button
                          type="button"
                          disabled={emailing === `${order.id}:confirmation`}
                          onClick={() => void resendEmail(order.id, 'confirmation')}
                          className="rounded-lg border px-3 py-2 text-left text-sm hover:bg-gray-50 disabled:opacity-50"
                        >
                          Reenviar confirmación
                        </button>
                        <button
                          type="button"
                          disabled={emailing === `${order.id}:status`}
                          onClick={() => void resendEmail(order.id, 'status')}
                          className="rounded-lg border px-3 py-2 text-left text-sm hover:bg-gray-50 disabled:opacity-50"
                        >
                          Reenviar estado
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-sm font-medium">Productos ({order.items.length})</p>
                    {order.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-lg bg-white p-3 text-sm"
                      >
                        <div className="flex items-center gap-3">
                          {item.image && (
                            <div className="relative h-12 w-12 overflow-hidden rounded bg-gray-100">
                              <Image
                                src={item.image}
                                alt={item.name}
                                fill
                                className="object-cover"
                              />
                            </div>
                          )}
                          <div>
                            <p className="font-medium">{item.name}</p>
                            <p className="text-xs text-gray-500">
                              Talla: {item.size}
                              {item.color ? ` · Color: ${item.color}` : ''} · Cant: {item.quantity}
                              {item.variantSku ? ` · SKU: ${item.variantSku}` : ''}
                            </p>
                          </div>
                        </div>
                        <p className="font-medium">
                          ${(item.price * item.quantity).toLocaleString('es-CL')}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )
        })}

        {orders.length === 0 && (
          <div className="rounded-xl border bg-white py-12 text-center text-gray-500">
            <BrandIcon name="package" className="mx-auto mb-2 h-6 w-6" />
            <p>No hay órdenes que coincidan con los filtros</p>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex flex-wrap justify-center gap-2">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => {
            const params = new URLSearchParams(searchParams.toString())
            params.set('page', String(p))
            return (
              <Link
                key={p}
                href={`/admin/orders?${params.toString()}`}
                className={`rounded-lg border px-3 py-1 text-sm ${
                  p === page ? 'border-black bg-black text-white' : 'hover:bg-gray-100'
                }`}
              >
                {p}
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
