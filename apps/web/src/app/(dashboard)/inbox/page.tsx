'use client'
import { useState } from 'react'
import { Search, MoreHorizontal, Smile, Paperclip, Bookmark, Send } from 'lucide-react'
import { AvatarInitials } from '@/components/ui/avatar-initials'
import { ChannelIcon } from '@/components/ui/channel-icon'
import { StatusBadge } from '@/components/ui/status-badge'
import { conversations } from '@/lib/data'
import { formatINR } from '@/lib/utils'

const MESSAGES = [
  { from:'in',  text:"Hi! I wanted to know if you have this in size M?",                                time:'10:28 AM' },
  { from:'out', text:"Hi Priya! Yes, we have this in size M. Would you like me to share the details with you?", time:'10:29 AM' },
  { from:'in',  text:"Yes please, share the details and price.",                                          time:'10:29 AM' },
  { from:'product', name:'Floral Maxi Dress — Red', size:'Size: M', price:1499 },
  { from:'out', text:"Here are the details. Let me know if you need anything else.",                      time:'10:30 AM' },
  { from:'in',  text:"Looks great! How can I place an order?",                                           time:'10:30 AM' },
  { from:'out', text:"You can place the order through this link: https://squiggly.com/checkout/fmd-001-m\nLet me know once you place the order.", time:'10:31 AM' },
  { from:'in',  text:"Ordered! ✅",                                                                      time:'10:32 AM' },
  { from:'out', text:"Thank you so much! We will ship it soon. You will receive tracking details shortly.", time:'10:33 AM' },
]

const TABS = ['All','Unread','Open','Snoozed']
const BADGE_COUNTS = [24, 12, 8, 4]

export default function InboxPage() {
  const [selected, setSelected] = useState(conversations[0].id)
  const [activeTab, setActiveTab] = useState('All')
  const [composerTab, setComposerTab] = useState<'Reply'|'Note'>('Reply')
  const [message, setMessage] = useState('')

  const selectedConv = conversations.find(c => c.id === selected)!

  return (
    <div className="flex flex-1 overflow-hidden h-full">
      {/* Conversation list */}
      <div className="w-[320px] shrink-0 border-r border-sq-200 flex flex-col overflow-hidden">
        <div className="p-4 border-b border-sq-200">
          <p className="text-[18px] font-bold text-sq-900">Inbox</p>
          <p className="text-[12px] text-sq-500">All your Instagram & WhatsApp conversations</p>
          <div className="flex gap-4 mt-3 border-b border-sq-200">
            {TABS.map((t, i) => (
              <button key={t} onClick={() => setActiveTab(t)}
                className={`text-[13px] pb-2 flex items-center gap-1 transition-colors ${
                  activeTab === t ? 'text-brand-indigo border-b-2 border-brand-indigo font-medium' : 'text-sq-500 hover:text-sq-700'
                }`}
              >
                {t}
                {BADGE_COUNTS[i] > 0 && (
                  <span className={`text-[10px] rounded-full px-1 ${activeTab === t ? 'bg-brand-indigo text-white' : 'bg-sq-200 text-sq-600'}`}>
                    {BADGE_COUNTS[i]}
                  </span>
                )}
              </button>
            ))}
          </div>
          <div className="relative mt-3">
            <Search size={13} className="absolute left-2.5 top-2.5 text-sq-400" />
            <input type="text" placeholder="Search conversations..."
              className="w-full pl-8 pr-3 py-2 text-[13px] bg-sq-50 border border-sq-200 rounded-lg focus:outline-none focus:border-brand-indigo" />
          </div>
        </div>

        <div className="overflow-auto flex-1">
          {conversations.map(conv => (
            <button key={conv.id} onClick={() => setSelected(conv.id)}
              className={`w-full text-left p-4 border-b border-sq-200 hover:bg-sq-50 transition-colors ${selected === conv.id ? 'bg-brand-indigo-light' : ''}`}>
              <div className="flex items-start gap-3">
                <div className="relative shrink-0">
                  <AvatarInitials name={conv.contact} size="md" />
                  <div className="absolute bottom-0 right-0 border-2 border-white rounded-full">
                    <ChannelIcon channel={conv.channel} size={14} />
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-[13px] font-semibold text-sq-900 truncate">{conv.contact}</p>
                    <span className="text-[11px] text-sq-400 ml-2 shrink-0">{conv.time}</span>
                  </div>
                  <p className="text-[12px] text-sq-500 truncate mt-0.5">{conv.lastMessage}</p>
                </div>
                {conv.unread > 0 && (
                  <span className="bg-brand-indigo text-white text-[10px] rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 shrink-0">
                    {conv.unread}
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Chat */}
      <div className="flex flex-col flex-1 overflow-hidden">
        <div className="px-4 py-3 border-b border-sq-200 bg-white flex items-center gap-3">
          <AvatarInitials name={selectedConv.contact} size="lg" />
          <div>
            <p className="text-[14px] font-semibold text-sq-900">{selectedConv.contact}</p>
            <p className="text-[12px] text-sq-500 flex items-center gap-1">
              <ChannelIcon channel={selectedConv.channel} size={12} />
              {selectedConv.channel === 'INSTAGRAM' ? 'Instagram' : 'WhatsApp'}
            </p>
          </div>
          <StatusBadge status="Open" className="ml-2" />
          <div className="ml-auto flex items-center gap-2">
            <span className="text-[12px] text-sq-500">Assigned to</span>
            <AvatarInitials name="Neha" size="sm" />
            <span className="text-[12px] text-sq-700 font-medium">Neha</span>
            <button className="text-sq-400 hover:text-sq-700 ml-2"><MoreHorizontal size={18} /></button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-4 bg-sq-50 flex flex-col gap-3">
          <div className="flex justify-center">
            <span className="text-[11px] text-sq-500 bg-sq-200 rounded px-3 py-1">Today</span>
          </div>
          {MESSAGES.map((m, i) => {
            if (m.from === 'product') {
              return (
                <div key={i} className="max-w-[280px]">
                  <div className="bg-white border border-sq-200 rounded-xl p-3 flex gap-3">
                    <div className="w-10 h-10 bg-sq-100 rounded-lg shrink-0" />
                    <div>
                      <p className="text-[13px] font-medium text-sq-900">{m.name}</p>
                      <p className="text-[12px] text-sq-500">{m.size}</p>
                      <p className="text-[14px] font-bold text-sq-900 mt-0.5">{formatINR(m.price!)}</p>
                    </div>
                  </div>
                </div>
              )
            }
            if (m.from === 'in') {
              return (
                <div key={i} className="flex items-end gap-2">
                  <AvatarInitials name={selectedConv.contact} size="sm" />
                  <div>
                    <div className="bg-white border border-sq-200 rounded-2xl rounded-bl-sm p-3 text-[13px] text-sq-800 whitespace-pre-line" style={{maxWidth:'65%'}}>
                      {m.text}
                    </div>
                    <span className="text-[10px] text-sq-400 ml-1">{m.time}</span>
                  </div>
                </div>
              )
            }
            return (
              <div key={i} className="flex items-end gap-2 flex-row-reverse">
                <div style={{maxWidth:'65%'}}>
                  <div className="bg-brand-indigo text-white rounded-2xl rounded-br-sm p-3 text-[13px] whitespace-pre-line">{m.text}</div>
                  <div className="flex items-center justify-end gap-1 mt-0.5">
                    <span className="text-[10px] text-sq-400">{m.time}</span>
                    <span className="text-[10px] text-sq-400">✓✓</span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        <div className="border-t border-sq-200 bg-white p-3">
          <div className="flex gap-4 border-b border-sq-200 mb-3">
            {(['Reply','Note'] as const).map(t => (
              <button key={t} onClick={() => setComposerTab(t)}
                className={`text-[13px] pb-2 transition-colors ${composerTab === t ? 'text-brand-indigo border-b-2 border-brand-indigo font-medium' : 'text-sq-500 hover:text-sq-700'}`}>
                {t}
              </button>
            ))}
          </div>
          <textarea value={message} onChange={e => setMessage(e.target.value)} placeholder="Type a message..."
            rows={2} className="w-full border border-sq-200 rounded-lg p-3 text-[13px] text-sq-800 resize-none focus:outline-none focus:border-brand-indigo" />
          <div className="flex items-center gap-1 mt-2">
            <button className="p-1.5 text-sq-400 hover:text-sq-700 rounded"><Smile size={16} /></button>
            <button className="p-1.5 text-sq-400 hover:text-sq-700 rounded"><Paperclip size={16} /></button>
            <button className="p-1.5 text-sq-400 hover:text-sq-700 rounded"><Bookmark size={16} /></button>
            <button className="ml-auto flex items-center gap-2 bg-brand-indigo text-white rounded-lg px-4 py-1.5 text-[13px] font-medium hover:bg-brand-indigo-hover transition-colors">
              <Send size={13} /> Send
            </button>
          </div>
        </div>
      </div>

      {/* Contact panel */}
      <aside className="w-[280px] shrink-0 border-l border-sq-200 bg-white overflow-auto p-4">
        <p className="text-[14px] font-semibold text-sq-900 mb-4">Contact Details</p>
        <div className="flex flex-col items-center text-center mb-4">
          <AvatarInitials name={selectedConv.contact} size="lg" className="w-14 h-14 text-[18px]" />
          <p className="font-bold text-[16px] text-sq-900 mt-2">{selectedConv.contact}</p>
          <p className="text-[13px] text-sq-500">@priya_sharma24</p>
          <p className="text-[12px] text-sq-400">Bangalore, India</p>
          <div className="flex gap-2 mt-3">
            <button className="border border-sq-200 text-sq-700 rounded-lg px-3 py-1 text-[12px] font-medium hover:bg-sq-50">View Profile</button>
            <button className="border border-sq-red text-sq-red rounded-lg px-3 py-1 text-[12px] font-medium hover:bg-sq-red-light">Block</button>
          </div>
        </div>

        <div className="space-y-2.5 border-t border-sq-200 pt-4">
          {[
            { label:'Email', value:'priyasharma24@gmail.com' },
            { label:'Phone', value:'+91 98765 43210' },
            { label:'Customer Since', value:'15 Aug 2024' },
            { label:'Total Orders', value:'3 Orders' },
            { label:'Total Spent', value:'₹4,497' },
            { label:'Last Order', value:'12 Oct 2024' },
          ].map(r => (
            <div key={r.label} className="flex justify-between gap-2">
              <span className="text-[12px] text-sq-500 shrink-0">{r.label}</span>
              <span className="text-[13px] text-sq-700 text-right">{r.value}</span>
            </div>
          ))}
        </div>

        <p className="text-[13px] font-semibold text-sq-900 mt-4 mb-2">Conversation Details</p>
        <div className="space-y-2">
          {[{ label:'Channel', value:'Instagram' },{ label:'Assigned To', value:'Neha' },{ label:'Priority', value:'Medium' },{ label:'First Message', value:'Today, 10:28 AM' }].map(r => (
            <div key={r.label} className="flex justify-between gap-2">
              <span className="text-[12px] text-sq-500">{r.label}</span>
              <span className="text-[13px] text-sq-700">{r.value}</span>
            </div>
          ))}
          <div className="flex justify-between items-center gap-2">
            <span className="text-[12px] text-sq-500">Status</span>
            <StatusBadge status="Open" />
          </div>
        </div>

        <p className="text-[12px] text-sq-500 mt-4 mb-2">Labels</p>
        <div className="flex flex-wrap gap-1">
          {['New Customer','Interested'].map(l => (
            <span key={l} className="bg-brand-indigo-light text-brand-indigo text-[11px] rounded-full px-2 py-0.5 font-medium">{l}</span>
          ))}
          <button className="text-[11px] text-sq-500 border border-sq-200 rounded-full px-2 py-0.5 hover:bg-sq-50">+ Add</button>
        </div>

        <p className="text-[12px] text-sq-500 mt-4 mb-2">Customer Activity</p>
        <div className="space-y-1">
          {[
            { icon:'📦', label:'Placed Order #ORD-1023', date:'12 Oct 2024', amount:'₹1,499' },
            { icon:'📦', label:'Placed Order #ORD-0987', date:'25 Sep 2024', amount:'₹1,799' },
            { icon:'💬', label:'Inquired about Floral Maxi Dress', date:'15 Aug 2024', amount:'' },
          ].map((a, i) => (
            <div key={i} className="flex items-start gap-2 py-2 border-b last:border-0">
              <span className="text-[13px] shrink-0">{a.icon}</span>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] text-sq-700">{a.label}</p>
                <p className="text-[11px] text-sq-500">{a.date}</p>
              </div>
              {a.amount && <span className="text-[13px] font-semibold text-sq-900 shrink-0">{a.amount}</span>}
            </div>
          ))}
        </div>
        <a href="#" className="block text-[13px] text-brand-indigo mt-3 hover:underline">View Full Profile →</a>
      </aside>
    </div>
  )
}
