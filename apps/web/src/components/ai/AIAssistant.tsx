'use client'

import { useState, useRef, useEffect } from 'react'
import { X, Send, Sparkles } from 'lucide-react'
import { MOCK_AI_RESPONSES } from '@/lib/mockData'

const TASKS = [
  { icon: '🚀', text: 'Create a Diwali campaign', href: '/campaigns' },
  { icon: '⚠️', text: 'Review low stock items', href: '/products' },
  { icon: '📦', text: 'You have pending orders', href: '/orders' },
  { icon: '📸', text: 'Share your bestseller on Instagram', href: '/buy-links' },
]

function pickResponse(input: string): string {
  const q = input.toLowerCase()
  if (q.includes('sales') || q.includes('increase') || q.includes('revenue')) return MOCK_AI_RESPONSES.sales
  if (q.includes('best') || q.includes('top') || q.includes('popular')) return MOCK_AI_RESPONSES.best
  if (q.includes('stock') || q.includes('inventory') || q.includes('restock')) return MOCK_AI_RESPONSES.inventory
  if (q.includes('instagram') || q.includes('whatsapp') || q.includes('channel')) return MOCK_AI_RESPONSES.channel
  if (q.includes('order') || q.includes('pending') || q.includes('fulfill')) return MOCK_AI_RESPONSES.orders
  return MOCK_AI_RESPONSES.default
}

export function AIAssistant() {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<{ role: 'user' | 'ai'; text: string }[]>([])
  const [input, setInput] = useState('')
  const [isThinking, setIsThinking] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isThinking])

  const send = () => {
    const text = input.trim()
    if (!text || isThinking) return
    setInput('')
    setMessages((prev) => [...prev, { role: 'user', text }])
    setIsThinking(true)
    setTimeout(() => {
      setMessages((prev) => [...prev, { role: 'ai', text: pickResponse(text) }])
      setIsThinking(false)
    }, 700)
  }

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        title="AI Assistant"
        className="fixed bottom-6 right-6 w-12 h-12 bg-brand-indigo hover:bg-brand-indigo-hover text-white rounded-full shadow-lg flex items-center justify-center transition-all z-40"
      >
        <Sparkles size={20} />
      </button>
    )
  }

  return (
    <div className="fixed bottom-6 right-6 w-[320px] bg-white border border-sq-200 rounded-xl shadow-xl z-40 flex flex-col overflow-hidden" style={{ maxHeight: '70vh' }}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-sq-200 bg-sq-50">
        <div className="flex items-center gap-2">
          <Sparkles size={15} className="text-brand-indigo" />
          <p className="text-[14px] font-semibold text-sq-900">AI Assistant</p>
        </div>
        <button onClick={() => setIsOpen(false)} className="text-sq-400 hover:text-sq-700">
          <X size={15} />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 min-h-0">
        {messages.length === 0 ? (
          <>
            <p className="text-[12px] text-sq-500 font-medium">Here are a few things you can do today:</p>
            <div className="space-y-0">
              {TASKS.map((task, i) => (
                <a
                  key={i}
                  href={task.href}
                  className="flex items-center gap-2.5 py-2.5 px-2 rounded-lg hover:bg-brand-indigo-light transition-colors"
                  onClick={() => setIsOpen(false)}
                >
                  <span className="text-[14px] shrink-0">{task.icon}</span>
                  <span className="text-[13px] text-sq-700">{task.text}</span>
                </a>
              ))}
            </div>
          </>
        ) : (
          messages.map((m, i) => (
            <div
              key={i}
              className={`text-[13px] px-3 py-2 rounded-xl max-w-[92%] ${
                m.role === 'user'
                  ? 'bg-brand-indigo text-white ml-auto'
                  : 'bg-sq-50 text-sq-800'
              }`}
            >
              {m.text}
            </div>
          ))
        )}
        {isThinking && (
          <div className="text-[13px] px-3 py-2 bg-sq-50 text-sq-400 rounded-xl max-w-[80%]">
            Thinking…
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t border-sq-200 p-3 flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && send()}
          placeholder="Ask anything…"
          className="flex-1 border border-sq-200 rounded-lg px-3 py-1.5 text-[13px] text-sq-700 focus:outline-none focus:border-brand-indigo"
        />
        <button
          onClick={send}
          disabled={!input.trim() || isThinking}
          className="bg-brand-indigo text-white rounded-lg p-1.5 hover:bg-brand-indigo-hover transition-colors disabled:opacity-50"
        >
          <Send size={14} />
        </button>
      </div>
    </div>
  )
}
