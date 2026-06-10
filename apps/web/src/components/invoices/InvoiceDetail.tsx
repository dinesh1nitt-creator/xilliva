'use client'

import { X, Download, Printer, Share2 } from 'lucide-react'
import { formatPrice } from '@/lib/formatters'
import type { ApiInvoice } from '@/lib/types'

export function InvoiceDetail({
  invoice,
  onClose,
}: {
  invoice: ApiInvoice
  onClose: () => void
}) {
  const handlePrint = () => window.print()

  return (
    <div className="w-[520px] shrink-0 border-l border-sq-200 overflow-auto bg-white flex flex-col">
      {/* Header */}
      <div className="px-5 py-4 border-b border-sq-200 sticky top-0 bg-white z-10">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[16px] font-bold font-mono text-sq-900">{invoice.invoiceNumber}</p>
            <p className="text-[12px] text-sq-500 mt-0.5">
              Generated:{' '}
              {new Date(invoice.generatedAt).toLocaleDateString('en-IN', {
                day: '2-digit', month: 'short', year: 'numeric',
              })}
            </p>
          </div>
          <button onClick={onClose} className="text-sq-400 hover:text-sq-700 mt-0.5 shrink-0">
            <X size={16} />
          </button>
        </div>

        <div className="flex gap-2 mt-3">
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 border border-sq-200 rounded-lg px-3 py-1.5 text-[13px] text-sq-700 hover:bg-sq-50"
          >
            <Download size={13} /> Download PDF
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 border border-sq-200 rounded-lg px-3 py-1.5 text-[13px] text-sq-700 hover:bg-sq-50"
          >
            <Printer size={13} /> Print
          </button>
          <button className="flex items-center gap-1.5 border border-sq-200 rounded-lg px-3 py-1.5 text-[13px] text-sq-700 hover:bg-sq-50">
            <Share2 size={13} /> Share
          </button>
        </div>
      </div>

      <div className="p-5 space-y-5 flex-1">
        {/* Customer Info */}
        <div className="border border-sq-200 rounded-xl p-4">
          <p className="text-[13px] font-semibold text-sq-900 mb-3">Bill To</p>
          <div className="space-y-0.5">
            <p className="text-[13px] font-medium text-sq-900">{invoice.customerName}</p>
            <p className="text-[13px] text-sq-600">{invoice.customerPhone}</p>
            {invoice.customerEmail && (
              <p className="text-[13px] text-sq-600">{invoice.customerEmail}</p>
            )}
            {invoice.address && (
              <p className="text-[13px] text-sq-500 mt-1">
                {[invoice.address.street, invoice.address.city, invoice.address.state, invoice.address.pincode]
                  .filter(Boolean)
                  .join(', ')}
              </p>
            )}
          </div>
        </div>

        {/* Line items */}
        <div className="border border-sq-200 rounded-xl overflow-hidden">
          <div className="bg-sq-50 border-b border-sq-200 px-4 py-2.5">
            <p className="text-[13px] font-semibold text-sq-900">Items</p>
          </div>
          <table className="w-full text-[12px]">
            <thead className="border-b border-sq-100">
              <tr>
                <th className="text-left px-4 py-2 font-medium text-sq-500">Product</th>
                <th className="text-left px-4 py-2 font-medium text-sq-500">HSN</th>
                <th className="text-right px-4 py-2 font-medium text-sq-500">Qty</th>
                <th className="text-right px-4 py-2 font-medium text-sq-500">Rate</th>
                <th className="text-right px-4 py-2 font-medium text-sq-500">Tax%</th>
                <th className="text-right px-4 py-2 font-medium text-sq-500">Amount</th>
              </tr>
            </thead>
            <tbody>
              {invoice.lineItems.map((item, i) => (
                <tr key={i} className="border-b border-sq-100 last:border-0">
                  <td className="px-4 py-2 font-medium text-sq-900 break-words">{item.productName}</td>
                  <td className="px-4 py-2 text-sq-500 font-mono">{item.hsnCode ?? item.sacCode ?? '—'}</td>
                  <td className="px-4 py-2 text-right text-sq-600">{item.quantity}</td>
                  <td className="px-4 py-2 text-right text-sq-700">{formatPrice(item.sellingPrice)}</td>
                  <td className="px-4 py-2 text-right text-sq-500">
                    {item.taxRate > 0 ? `${(item.taxRate / 100).toFixed(0)}%` : 'Nil'}
                  </td>
                  <td className="px-4 py-2 text-right font-semibold text-sq-900">
                    {formatPrice(item.lineTotal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Tax breakdown */}
        <div className="border border-sq-200 rounded-xl p-4">
          <p className="text-[13px] font-semibold text-sq-900 mb-3">
            {invoice.isBillOfSupply ? 'Bill of Supply' : 'Tax Breakdown (GST)'}
          </p>

          {invoice.isBillOfSupply ? (
            <p className="text-[13px] text-sq-500">
              No GST applicable (Bill of Supply — composition dealer or exempt goods).
            </p>
          ) : (
            <div className="space-y-2">
              <div className="flex justify-between text-[13px]">
                <span className="text-sq-600">Subtotal</span>
                <span className="text-sq-800 font-medium">{formatPrice(invoice.subtotal)}</span>
              </div>
              {invoice.cgst > 0 && (
                <div className="flex justify-between text-[13px]">
                  <span className="text-sq-500">CGST</span>
                  <span className="text-sq-700">{formatPrice(invoice.cgst)}</span>
                </div>
              )}
              {invoice.sgst > 0 && (
                <div className="flex justify-between text-[13px]">
                  <span className="text-sq-500">SGST</span>
                  <span className="text-sq-700">{formatPrice(invoice.sgst)}</span>
                </div>
              )}
              {invoice.igst > 0 && (
                <div className="flex justify-between text-[13px]">
                  <span className="text-sq-500">IGST</span>
                  <span className="text-sq-700">{formatPrice(invoice.igst)}</span>
                </div>
              )}
              <div className="flex justify-between text-[13px] border-t border-sq-100 pt-2">
                <span className="text-sq-600">Total Tax</span>
                <span className="text-sq-800 font-medium">{formatPrice(invoice.totalTax)}</span>
              </div>
              <div className="flex justify-between text-[15px] font-bold border-t border-sq-200 pt-2">
                <span className="text-sq-900">Grand Total</span>
                <span className="text-sq-900">{formatPrice(invoice.total)}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
