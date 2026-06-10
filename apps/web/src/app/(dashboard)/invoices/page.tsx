'use client'

import { useState, useEffect, useRef } from 'react'
import { Search, FileText, MoreHorizontal, X } from 'lucide-react'
import { AvatarInitials } from '@/components/ui/avatar-initials'
import { InvoiceDetail } from '@/components/invoices/InvoiceDetail'
import { useInvoices } from '@/hooks/useInvoices'
import { formatPrice } from '@/lib/formatters'
import type { ApiInvoice } from '@/lib/types'

export default function InvoicesPage() {
  const {
    invoices,
    selectedInvoice,
    total,
    pages,
    currentPage,
    isLoading,
    error,
    fetchInvoices,
    fetchInvoiceDetail,
    setSelectedInvoice,
  } = useInvoices()

  const [searchInput, setSearchInput] = useState('')
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    fetchInvoices(1)
  }, [])

  const handleSearchChange = (val: string) => {
    setSearchInput(val)
    if (searchTimer.current) clearTimeout(searchTimer.current)
    searchTimer.current = setTimeout(() => {
      fetchInvoices(1, val)
    }, 400)
  }

  const handleSelectInvoice = (invoice: ApiInvoice) => {
    if (selectedInvoice?.id === invoice.id) {
      setSelectedInvoice(null)
    } else {
      setSelectedInvoice(invoice)
      fetchInvoiceDetail(invoice.id)
    }
  }

  return (
    <div className="flex flex-1 overflow-hidden h-full">
      {/* ── List pane ──────────────────────────────────────────────────── */}
      <div className="flex flex-col flex-1 overflow-hidden min-w-0">
        {/* Header */}
        <div className="px-6 pt-5 pb-0 shrink-0">
          <h1 className="text-[24px] font-bold text-sq-900">Invoices</h1>
          <p className="text-[13px] text-sq-500">View and download customer invoices with GST breakdown</p>

          {error && (
            <div className="mt-2 px-3 py-2 bg-sq-red-light text-sq-red-dark text-[13px] rounded-lg">
              {error}
            </div>
          )}
        </div>

        {/* Filter row */}
        <div className="flex items-center gap-3 px-6 py-3 border-b border-sq-200 mt-3 shrink-0">
          <div className="relative" style={{ width: 300 }}>
            <Search size={13} className="absolute left-2.5 top-2.5 text-sq-400" />
            <input
              placeholder="Search by invoice #, customer name or phone…"
              value={searchInput}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-[13px] border border-sq-200 rounded-lg bg-white focus:outline-none focus:border-brand-indigo"
            />
          </div>
          <button className="border border-sq-200 rounded-lg px-3 py-1.5 text-[13px] text-sq-600 hover:bg-sq-50 bg-white">
            Last 30 Days
          </button>
        </div>

        {/* Table */}
        <div className="flex-1 overflow-auto">
          {isLoading && invoices.length === 0 ? (
            <div className="flex items-center justify-center h-32 text-[13px] text-sq-400">
              Loading invoices…
            </div>
          ) : invoices.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 text-center">
              <FileText size={32} className="text-sq-300 mb-3" />
              <p className="text-[15px] font-semibold text-sq-700">No invoices found</p>
              <p className="text-[13px] text-sq-400 mt-1">
                {searchInput
                  ? `No results for "${searchInput}"`
                  : 'Invoices are auto-generated when orders are placed.'}
              </p>
            </div>
          ) : (
            <table className="w-full text-[13px]">
              <thead className="bg-sq-50 border-b border-sq-200 sticky top-0 z-10">
                <tr>
                  {['Invoice #', 'Customer', 'Date', 'Subtotal', 'Tax', 'Total', 'Type', ''].map((h, i) => (
                    <th
                      key={i}
                      className="text-left px-4 py-2.5 text-[11px] font-medium text-sq-500 uppercase whitespace-nowrap"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {invoices.map((invoice) => {
                  const isSelected = selectedInvoice?.id === invoice.id
                  return (
                    <tr
                      key={invoice.id}
                      onClick={() => handleSelectInvoice(invoice)}
                      className={`border-b border-sq-200 cursor-pointer transition-colors h-[52px] ${
                        isSelected
                          ? 'bg-brand-indigo-light border-l-2 border-l-brand-indigo'
                          : 'hover:bg-sq-50'
                      }`}
                    >
                      <td className="px-4">
                        <span className="font-mono text-[12px] text-brand-indigo">
                          {invoice.invoiceNumber}
                        </span>
                      </td>
                      <td className="px-4">
                        <div className="flex items-center gap-2">
                          <AvatarInitials name={invoice.customerName} size="sm" />
                          <div>
                            <p className="font-medium text-sq-900">{invoice.customerName}</p>
                            <p className="text-[11px] text-sq-500">{invoice.customerPhone}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 text-[12px] text-sq-500 whitespace-nowrap">
                        {new Date(invoice.generatedAt).toLocaleDateString('en-IN', {
                          day: '2-digit', month: 'short', year: 'numeric',
                        })}
                      </td>
                      <td className="px-4 text-sq-700">{formatPrice(invoice.subtotal)}</td>
                      <td className="px-4 text-sq-500">{formatPrice(invoice.totalTax)}</td>
                      <td className="px-4 font-semibold text-sq-900">{formatPrice(invoice.total)}</td>
                      <td className="px-4">
                        <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                          invoice.isBillOfSupply
                            ? 'bg-sq-amber-light text-sq-amber-dark'
                            : 'bg-brand-indigo-light text-brand-indigo'
                        }`}>
                          {invoice.isBillOfSupply ? 'Bill of Supply' : 'Tax Invoice'}
                        </span>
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
              ? 'No invoices'
              : `Showing ${(currentPage - 1) * 50 + 1}–${Math.min(currentPage * 50, total)} of ${total} invoices`}
          </span>
          <div className="flex items-center gap-1">
            <button
              disabled={currentPage <= 1}
              onClick={() => fetchInvoices(currentPage - 1, searchInput)}
              className="w-7 h-7 rounded text-[13px] flex items-center justify-center text-sq-600 hover:bg-sq-100 disabled:opacity-40"
            >
              ←
            </button>
            {Array.from({ length: Math.min(pages, 5) }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                onClick={() => fetchInvoices(p, searchInput)}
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
              onClick={() => fetchInvoices(currentPage + 1, searchInput)}
              className="w-7 h-7 rounded text-[13px] flex items-center justify-center text-sq-600 hover:bg-sq-100 disabled:opacity-40"
            >
              →
            </button>
          </div>
        </div>
      </div>

      {/* ── Invoice detail pane ────────────────────────────────────────── */}
      {selectedInvoice && (
        <InvoiceDetail
          invoice={selectedInvoice}
          onClose={() => setSelectedInvoice(null)}
        />
      )}
    </div>
  )
}
