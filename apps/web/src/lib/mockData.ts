import type { TopProduct, TopCustomer, ChartDataPoint } from '@/lib/types'

// 30-day fixed chart data (revenue in rupees, orders count)
export const MOCK_CHART_DATA: ChartDataPoint[] = [
  { date:'12 May', revenue:2840, orders:8  },
  { date:'13 May', revenue:3210, orders:9  },
  { date:'14 May', revenue:2980, orders:7  },
  { date:'15 May', revenue:3820, orders:11 },
  { date:'16 May', revenue:4150, orders:12 },
  { date:'17 May', revenue:3560, orders:10 },
  { date:'18 May', revenue:4420, orders:13 },
  { date:'19 May', revenue:3980, orders:11 },
  { date:'20 May', revenue:4810, orders:14 },
  { date:'21 May', revenue:5230, orders:15 },
  { date:'22 May', revenue:4760, orders:13 },
  { date:'23 May', revenue:5680, orders:16 },
  { date:'24 May', revenue:5120, orders:14 },
  { date:'25 May', revenue:6340, orders:18 },
  { date:'26 May', revenue:5890, orders:17 },
  { date:'27 May', revenue:6720, orders:19 },
  { date:'28 May', revenue:6180, orders:17 },
  { date:'29 May', revenue:7050, orders:20 },
  { date:'30 May', revenue:6540, orders:18 },
  { date:'31 May', revenue:7890, orders:22 },
  { date:'01 Jun', revenue:7230, orders:21 },
  { date:'02 Jun', revenue:8410, orders:24 },
  { date:'03 Jun', revenue:7860, orders:22 },
  { date:'04 Jun', revenue:9020, orders:26 },
  { date:'05 Jun', revenue:8450, orders:24 },
  { date:'06 Jun', revenue:9780, orders:28 },
  { date:'07 Jun', revenue:9120, orders:26 },
  { date:'08 Jun', revenue:10340, orders:30 },
  { date:'09 Jun', revenue:9670, orders:27 },
  { date:'10 Jun', revenue:11250, orders:32 },
]

export const MOCK_TOP_PRODUCTS: TopProduct[] = [
  { id:'p1', name:'Floral Maxi Dress',   units:128, revenue:19187200 },
  { id:'p2', name:'Jhumka Earrings',     units:156, revenue: 9344400 },
  { id:'p3', name:'Handmade Necklace',   units: 85, revenue: 7641500 },
  { id:'p4', name:'Cotton Kurti Set',    units: 42, revenue: 5035800 },
  { id:'p5', name:'Silk Saree',          units: 28, revenue: 6997200 },
]

export const MOCK_TOP_CUSTOMERS: TopCustomer[] = [
  { id:'c1', name:'Priya Sharma',  phone:'+919876543210', totalRevenue: 895000, orderCount:5 },
  { id:'c2', name:'Neha Patel',    phone:'+919876543211', totalRevenue: 729000, orderCount:4 },
  { id:'c3', name:'Rahul Verma',   phone:'+919876543212', totalRevenue: 685000, orderCount:3 },
  { id:'c4', name:'Ananya Singh',  phone:'+919876543213', totalRevenue: 542000, orderCount:2 },
  { id:'c5', name:'Karan Mehta',   phone:'+919876543214', totalRevenue: 489000, orderCount:2 },
]

export const MOCK_AI_RESPONSES: Record<string, string> = {
  sales:
    'Based on your data, you could: (1) Create a flash sale on your top products — Floral Maxi Dress is your #1 seller, (2) Bundle slow-moving items with bestsellers, (3) Send a reminder to customers who haven\'t ordered in 30 days.',
  best:
    'Your best seller is Floral Maxi Dress with 128 units sold this month, generating ₹1,91,872 in revenue. It has a 4.2% conversion rate from your Instagram links.',
  inventory:
    'You have items with low stock. I recommend reviewing: Printed Kurti (check stock), Beaded Clutch Bag (low stock). Would you like me to show all low stock products?',
  channel:
    'Your top engagement channel is Instagram (60% of orders). WhatsApp accounts for 40%. Consider creating more Instagram-focused campaigns to leverage your strength.',
  orders:
    'You have pending orders awaiting action. The oldest pending order is from this morning. Check your Orders page to update status and keep customers informed.',
  default:
    'I can help with sales insights, inventory management, customer analytics, and campaign recommendations. Try asking about your best products, sales trends, or customer engagement!',
}
