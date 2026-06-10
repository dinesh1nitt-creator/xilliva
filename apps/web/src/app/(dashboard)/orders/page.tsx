'use client'

import { useState, useEffect, useRef } from 'react'
import { Search, Download, Upload, MoreHorizontal, Printer, ChevronDown, X } from 'lucide-react'
import { StatusBadge } from '@/components/ui/status-badge'
import { AvatarInitials } from '@/components/ui/avatar-initials'
import { ChannelIcon } from '@/components/ui/channel-icon'
import { OrderTimeline } from '@/components/orders/OrderTimeline'
import { useOrders } from '@/hooks/useOrders'
import { formatPrice } from '@/lib/formatters'
import {
  getApiStatusLabel,
  getPaymentStatusLabel,
  getPaymentMethodLabel,
} from '@/lib/orderHelpers'
import type { ApiOrder } from '@/lib/types'

const STATUS_TABS = [
  { label: 'All Orders',     value: '' },
  { label: 'Pending',        value: 'created' },
  { label: 'Confirmed',      value: 'confirmed' },
  { label: 'Awaiting Pickup',value: 'processing' },
  { label: 'In Transit',     value: 'shipped' },
  { label: 'Delivered',      value: 'delivered' },
  { label: 'Cancelled',      value: 'cancelled' },
]

const STATUS_UPDATE_OPTIONS = [
  { label: 'Mark as Confirmed',       value: 'confirmed' },
  { label: 'Mark as Awaiting Pickup', value: 'processing' },
  { label: 'Mark as In Transit',      value: 'shipped' },
  { label: 'Mark as Delivered',       value: 'delivered' },
  { label: 'Cancel Order',            value: 'cancelled' },
]

export default function OrdersPage() {
  const {
    orders,
    selectedOrder,
    total,
    pages,
    currentPage,
    isLoading,
    isSaving,
    error,
    fetchOrders,
    fetchOrderDetail,
    updateOrderStatus,
    setSelectedOrder,
  } = useOrders()

  const [activeTab, setActiveTab] = useState('')
  const [search, setSearch] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [showStatusMenu, setShowStatusMenu] = useState(false)
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    fetchOrders(1, search, activeTab)
  }, [activeTab])

  const handleSearchChange = (val: string) => {
    setSearchInput(val)
    if (searchTimer.current) clearTimeout(searchTimer.current)
    searchTimer.current = setTimeout(() => {
      setSearch(val)
      fetchOrders(1, val, activeTab)
    }, 400)
  }

  const handleSelectOrder = (order: ApiOrder) => {
    if (selectedOrder?.id === order.id) {
      setSelectedOrder(null)
    } else {
      setSelectedOrder(order)
      fetchOrderDetail(order.id)
    }
  }

  const handleUpdateStatus = async (newStatus: string) => {
    if (!selectedOrder) return
    setShowStatusMenu(false)
    await updateOrderStatus(selectedOrder.id, newStatus)
  }

  return (
    <div className="flex flex-1 overflow-hidden h-full">
      {/* ── List pane ──────────────────────────────────────────────────── */}
      <div className="flex flex-col flex-1 overflow-hidden min-w-0">
        {/* Header */}
        <div className="px-6 pt-5 pb-0 shrink-0">
          <h1 className="text-[24px] font-bold text-sq-900">Orders</h1>
          <p className="text-[13px] text-sq-500">Track, manage and fulfill all customer orders</p>

          {error && (
            <div className="mt-2 px-3 py-2 bg-sq-red-light text-sq-red-dark text-[13px] rounded-lg">
              {error}
            </div>
          )}

          <div className="flex items-center gap-2 mt-3">
            <div className="flex-1" />
            <button className="flex items-center gap-1.5 border border-sq-200 rounded-lg px-3 py-1.5 text-[13px] text-sq-600 hover:bg-sq-50 bg-white">
              <Download size={13} /> Export
            </button>
            <button className="flex items-center gap-1.5 border border-sq-200 rounded-lg px-3 py-1.5 text-[13px] text-sq-600 hover:bg-sq-50 bg-white">
              <Upload size={13} /> Import
            </button>
            <button className="bg-brand-indigo text-white rounded-lg px-3 py-1.5 text-[13px] font-medium hover:bg-brand-indigo-hover">
              + Create Order
            </button>
          </div>
        </div>

        {/* Status tabs */}
        <div className="flex gap-6 px-6 border-b border-sq-200 mt-3 shrink-0 overflow-x-auto">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.value}
              onClick={() => setActiveTab(tab.value)}
              className={`text-[13px] pb-2.5 flex items-center gap-1 whitespace-nowrap transition-colors ${
                activeTab === tab.value
                  ? 'text-brand-indigo border-b-2 border-brand-indigo font-medium'
                  : 'text-sq-500 hover:text-sq-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Filter row */}
        <div className="flex items-center gap-3 px-6 py-2.5 bg-sq-50 border-b border-sq-200 shrink-0">
          <div className="relative" style={{ width: 280 }}>
            <Search size={13} className="absolute left-2.5 top-2.5 text-sq-400" />
            <input
              placeholder="Search by order #, customer name or phone…"
              value={searchInput}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-[13px] border border-sq-200 rounded-lg bg-white focus:outline-none focus:border-brand-indigo"
            />
          </div>
          <button className="border border-sq-200 rounded-lg px-3 py-1.5 text-[13px] text-sq-600 hover:bg-sq-50 bg-white">
            Last 30 Days
          </button>
          <button className="border border-sq-200 rounded-lg px-3 py-1.5 text-[13px] text-sq-600 hover:bg-sq-50 bg-white">
            Filters
          </button>
        </div>

        {/* Table */}
        <div className="flex-1 overflow-auto">
          {isLoading && orders.length === 0 ? (
            <div className="flex items-center justify-center h-32 text-[13px] text-sq-400">
              Loading orders…
            </div>
          ) : orders.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 text-center">
              <p className="text-[15px] font-semibold text-sq-700">No orders found</p>
              <p className="text-[13px] text-sq-400 mt-1">
                {search ? `No results for "${search}"` : 'Orders will appear here once placed.'}
              </p>
            </div>
          ) : (
            <table className="w-full text-[13px]">
              <thead className="bg-sq-50 border-b border-sq-200 sticky top-0 z-10">
                <tr>
                  {['', 'Order ID', 'Customer', 'Amount', 'Payment', 'Status', 'Channel', 'Date', ''].map((h, i) => (
                    <th key={i} className="text-left px-4 py-2.5 text-[11px] font-medium text-sq-500 uppercase whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => {
                  const isSelected = selectedOrder?.id === order.id
                  const displayStatus = getApiStatusLabel(order.status)
                  const payStatus = getPaymentStatusLabel(order.payment.status)
                  return (
                    <tr
                      key={order.id}
                      onClick={() => handleSelectOrder(order)}
                      className={`border-b border-sq-200 cursor-pointer transition-colors h-[52px] ${
                        isSelected
                          ? 'bg-brand-indigo-light border-l-2 border-l-brand-indigo'
                          : 'hover:bg-sq-50'
                      }`}
                    >
                      <td className="px-4">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {}}
                          onClick={(e) => e.stopPropagation()}
                          className="accent-brand-indigo"
                        />
                      </td>
                      <td className="px-4">
                        <span className="font-mono text-[12px] text-brand-indigo">
                          {order.orderNumber}
                        </span>
                      </td>
                      <td className="px-4">
                        <div className="flex items-center gap-2">
                          <AvatarInitials name={order.snapshot.name} size="sm" />
                          <div>
                            <p className="font-medium text-sq-900">{order.snapshot.name}</p>
                            <p className="text-[11px] text-sq-500">{order.snapshot.phone}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 font-semibold text-sq-900">
                        {formatPrice(order.total)}
                      </td>
                      <td className="px-4">
                        <StatusBadge status={payStatus} />
                        <p className="text-[11px] text-sq-500 mt-0.5">
                          {getPaymentMethodLabel(order.payment.method)}
                        </p>
                      </td>
                      <td className="px-4">
                        <StatusBadge status={displayStatus} />
                      </td>
                      <td className="px-4">
                        <ChannelIcon channel="INSTAGRAM" size={16} />
                      </td>
                      <td className="px-4 text-[12px] text-sq-500 whitespace-nowrap">
                        {order.createdAt.slice(0, 10)}
                      </td>
                      <td className="px-4">
                        <button
                          className="text-sq-400 hover:text-sq-700"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <MoreHorizontal size={16} />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        <div className="border-t border-sq-200 px-6 py-3 flex items-center justify-between bg-white shrink-0">
          <span className="text-[13px] text-sq-500">
            {total === 0
              ? 'No orders'
              : `Showing ${(currentPage - 1) * 50 + 1}–${Math.min(currentPage * 50, total)} of ${total} orders`}
          </span>
          <div className="flex items-center gap-1">
            <button
              disabled={currentPage <= 1}
              onClick={() => fetchOrders(currentPage - 1, search, activeTab)}
              className="w-7 h-7 rounded text-[13px] flex items-center justify-center text-sq-600 hover:bg-sq-100 disabled:opacity-40"
            >
              ←
            </button>
            {Array.from({ length: Math.min(pages, 5) }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                onClick={() => fetchOrders(p, search, activeTab)}
                className={`w-7 h-7 rounded text-[13px] flex items-center justify-center ${
                  p === currentPage ? 'bg-brand-indigo text-white' : 'text-sq-600 hover:bg-sq-100'
                }`}
              >
                {p}
              </button>
            ))}
            {pages > 5 && <span className="text-sq-400 text-[13px]">…</span>}
            <button
              disabled={currentPage >= pages}
              onClick={() => fetchOrders(currentPage + 1, search, activeTab)}
              className="w-7 h-7 rounded text-[13px] flex items-center justify-center text-sq-600 hover:bg-sq-100 disabled:opacity-40"
            >
              →
            </button>
          </div>
        </div>
      </div>

      {/* ── Detail pane ────────────────────────────────────────────────── */}
      {selectedOrder && (
        <div className="w-[480px] shrink-0 border-l border-sq-200 overflow-auto bg-white flex flex-col">
          {/* Detail header */}
          <div className="px-4 py-3 border-b border-sq-200 sticky top-0 bg-white z-10">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[16px] font-bold font-mono text-sq-900">
                  {selectedOrder.orderNumber}
                </p>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <StatusBadge status={getApiStatusLabel(selectedOrder.status)} />
                  <span className="text-[12px] text-sq-500">
                    {new Date(selectedOrder.createdAt).toLocaleDateString('en-IN', {
                      day: '2-digit', month: 'short', year: 'numeric',
                    })}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="text-sq-400 hover:text-sq-700 ml-2 mt-0.5 shrink-0"
              >
                <X size={16} />
              </button>
            </div>

            {/* Action buttons */}
            <div className="flex gap-2 mt-3 flex-wrap">
              <div className="relative">
                <button
                  onClick={() => setShowStatusMenu((v) => !v)}
                  className="flex items-center gap-1.5 border border-sq-200 rounded-lg px-3 py-1.5 text-[13px] text-sq-700 hover:bg-sq-50"
                  disabled={isSaving}
                >
                  Update Status <ChevronDown size={12} />
                </button>
                {showStatusMenu && (
                  <div className="absolute top-full left-0 mt-1 bg-white border border-sq-200 rounded-lg shadow-lg z-20 min-w-[200px]">
                    {STATUS_UPDATE_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => handleUpdateStatus(opt.value)}
                        className={`block w-full text-left px-4 py-2 text-[13px] hover:bg-sq-50 ${
                          selectedOrder.status === opt.value
                            ? 'text-brand-indigo font-medium'
                            : 'text-sq-700'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <button className="flex items-center gap-1.5 border border-sq-200 rounded-lg px-3 py-1.5 text-[13px] text-sq-700 hover:bg-sq-50">
                <Printer size={13} /> Print Invoice
              </button>
            </div>
          </div>

          <div className="p-4 space-y-4 flex-1">
            {/* Order summary */}
            <div className="border border-sq-200 rounded-xl p-4">
              <p className="text-[13px] font-semibold text-sq-900 mb-3">Order Summary</p>
              <div className="space-y-0">
                {[
                  { label: 'Customer',  value: selectedOrder.snapshot.name },
                  { label: 'Phone',     value: selectedOrder.snapshot.phone },
                  { label: 'Email',     value: selectedOrder.snapshot.email ?? '—' },
                  {
                    label: 'Address',
                    value: [
                      selectedOrder.address.street,
                      selectedOrder.address.city,
                      selectedOrder.address.state,
                      selectedOrder.address.pincode,
                    ].filter(Boolean).join(', '),
                  },
                  { label: 'Payment',   value: getPaymentMethodLabel(selectedOrder.payment.method) },
                ].map((r) => (
                  <div key={r.label} className="flex gap-3 py-1.5 border-b last:border-0">
                    <span className="text-[12px] text-sq-500 w-28 shrink-0">{r.label}</span>
                    <span className="text-[13px] text-sq-700 break-words min-w-0">{r.value}</span>
                  </div>
                ))}
                <div className="flex gap-3 py-1.5 border-b">
                  <span className="text-[12px] text-sq-500 w-28 shrink-0">Pay Status</span>
                  <StatusBadge status={getPaymentStatusLabel(selectedOrder.payment.status)} />
                </div>
                {selectedOrder.payment.transactionId && (
                  <div className="flex gap-3 py-1.5 border-b">
                    <span className="text-[12px] text-sq-500 w-28 shrink-0">Txn ID</span>
                    <span className="text-[12px] font-mono text-sq-600 break-all">{selectedOrder.payment.transactionId}</span>
                  </div>
                )}
                <div className="flex gap-3 py-1.5">
                  <span className="text-[12px] text-sq-500 w-28 shrink-0">Order Total</span>
                  <span className="text-[13px] font-semibold text-sq-900">
                    {formatPrice(selectedOrder.total)}
                    {' '}({selectedOrder.items.length} item{selectedOrder.items.length !== 1 ? 's' : ''})
                  </span>
                </div>
              </div>
            </div>

            {/* Order items */}
            <div className="border border-sq-200 rounded-xl p-4">
              <p className="text-[13px] font-semibold text-sq-900 mb-3">
                Order Items ({selectedOrder.items.length})
              </p>
              {selectedOrder.items.map((item, i) => (
                <div key={i} className="flex items-center gap-3 py-2 border-b last:border-0">
                  <div className="w-8 h-8 rounded-lg bg-sq-100 shrink-0 flex items-center justify-center text-[10px] text-sq-400">
                    {item.quantity}×
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-medium text-sq-900 truncate">{item.productName}</p>
                  </div>
                  <span className="text-[13px] text-sq-500 shrink-0">×{item.quantity}</span>
                  <span className="text-[13px] font-semibold text-sq-900 ml-2 shrink-0">
                    {formatPrice(item.price * item.quantity)}
                  </span>
                </div>
              ))}
              {/* Subtotals */}
              <div className="pt-3 mt-1 space-y-1.5">
                <div className="flex justify-between text-[13px]">
                  <span className="text-sq-500">Subtotal</span>
                  <span className="text-sq-700">{formatPrice(selectedOrder.subtotal)}</span>
                </div>
                <div className="flex justify-between text-[13px]">
                  <span className="text-sq-500">Tax (GST)</span>
                  <span className="text-sq-700">{formatPrice(selectedOrder.tax)}</span>
                </div>
                <div className="flex justify-between text-[14px] font-semibold border-t border-sq-200 pt-2 mt-1">
                  <span className="text-sq-900">Order Total</span>
                  <span className="text-sq-900">{formatPrice(selectedOrder.total)}</span>
                </div>
              </div>
            </div>

            {/* Timeline */}
            <OrderTimeline order={selectedOrder} />
          </div>
        </div>
      )}
    </div>
  )
}
