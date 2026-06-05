import type { Product, Order, Conversation, Campaign, Customer } from './types'

export const products: Product[] = [
  { id:'p1', name:'Floral Maxi Dress', sku:'FMD-001', price:1499, stock:45, status:'Active', category:'Dresses',
    variants:[
      { id:'v1', name:'Red/S', sku:'FMD-001-RS', price:1499, stock:15, status:'In stock' },
      { id:'v2', name:'Red/M', sku:'FMD-001-RM', price:1499, stock:18, status:'In stock' },
      { id:'v3', name:'Red/L', sku:'FMD-001-RL', price:1499, stock:12, status:'Low stock' },
    ], updatedAt:'2024-10-12' },
  { id:'p2', name:'Handmade Silver Necklace', sku:'HSN-002', price:2499, stock:22, status:'Active', category:'Jewellery', variants:[], updatedAt:'2024-10-11' },
  { id:'p3', name:'Chocolate Truffle Cake', sku:'CTC-003', price:499, stock:30, status:'Active', category:'Food', variants:[], updatedAt:'2024-10-10' },
  { id:'p4', name:'Skincare Glow Combo', sku:'SGC-004', price:999, stock:8, status:'Active', category:'Beauty', variants:[], updatedAt:'2024-10-09' },
  { id:'p5', name:'Printed Kurti Set', sku:'PKS-005', price:849, stock:0, status:'Out of stock', category:'Kurtis', variants:[], updatedAt:'2024-10-08' },
  { id:'p6', name:'Beaded Clutch Bag', sku:'BCB-006', price:1199, stock:5, status:'Active', category:'Bags', variants:[], updatedAt:'2024-10-07' },
  { id:'p7', name:'Scented Soy Candle', sku:'SSC-007', price:399, stock:60, status:'Active', category:'Home', variants:[], updatedAt:'2024-10-06' },
  { id:'p8', name:'Embroidered Cushion Cover', sku:'ECC-008', price:699, stock:3, status:'Active', category:'Home', variants:[], updatedAt:'2024-10-05' },
]

export const customers: Customer[] = [
  { id:'c1', name:'Priya Sharma',  email:'priya.sharma24@gmail.com',    phone:'+91 98765 43210', channels:['INSTAGRAM','WHATSAPP'], lifecycle:'VIP',      orders:24, totalSpent:48200, lastActive:'2h ago' },
  { id:'c2', name:'Neha Patel',    email:'neha.patel@gmail.com',        phone:'+91 87654 32109', channels:['INSTAGRAM'],            lifecycle:'Customer', orders:8,  totalSpent:14200, lastActive:'3h ago' },
  { id:'c3', name:'Rahul Verma',   email:'rahul.verma@gmail.com',       phone:'+91 76543 21098', channels:['INSTAGRAM'],            lifecycle:'Customer', orders:5,  totalSpent:9800,  lastActive:'5h ago' },
  { id:'c4', name:'Ananya Singh',  email:'ananya.singh@gmail.com',      phone:'+91 65432 10987', channels:['WHATSAPP'],             lifecycle:'Customer', orders:12, totalSpent:22400, lastActive:'1d ago' },
  { id:'c5', name:'Karan Mehta',   email:'karan.mehta@gmail.com',       phone:'+91 54321 09876', channels:['WHATSAPP'],             lifecycle:'Lead',     orders:2,  totalSpent:2800,  lastActive:'2d ago' },
  { id:'c6', name:'Simran Kaur',   email:'simran.kaur@gmail.com',       phone:'+91 43210 98765', channels:['WHATSAPP'],             lifecycle:'VIP',      orders:18, totalSpent:38600, lastActive:'2d ago' },
  { id:'c7', name:'Vikram Joshi',  email:'vikram.joshi@gmail.com',      phone:'+91 32109 87654', channels:['INSTAGRAM'],            lifecycle:'Customer', orders:6,  totalSpent:11200, lastActive:'3d ago' },
  { id:'c8', name:'Pooja Gupta',   email:'pooja.gupta@gmail.com',       phone:'+91 21098 76543', channels:['WHATSAPP'],             lifecycle:'Churned',  orders:1,  totalSpent:1499,  lastActive:'1w ago' },
  { id:'c9', name:'Meera Iyer',    email:'meera.iyer@gmail.com',        phone:'+91 19876 54321', channels:['INSTAGRAM','WHATSAPP'], lifecycle:'Customer', orders:9,  totalSpent:16800, lastActive:'3d ago' },
  { id:'c10',name:'Divya Nair',    email:'divya.nair@gmail.com',        phone:'+91 98123 45678', channels:['WHATSAPP'],             lifecycle:'Customer', orders:4,  totalSpent:7600,  lastActive:'5d ago' },
]

export const orders: Order[] = [
  { id:'o1', orderNumber:'XIL-100324', customer:{ name:'Priya Sharma', phone:'+91 98765 43210', email:'priya.sharma24@gmail.com' }, amount:1499, status:'Delivered', paymentMethod:'UPI', paymentStatus:'Paid', channel:'INSTAGRAM', createdAt:'2024-10-10T10:15:00', items:[{ name:'Floral Maxi Dress', variant:'Red, M', qty:1, price:1499 },{ name:'Gift Wrap', variant:'', qty:1, price:0 }] },
  { id:'o2', orderNumber:'XIL-100323', customer:{ name:'Neha Patel', phone:'+91 87654 32109', email:'neha.patel@gmail.com' }, amount:899, status:'Awaiting Pickup', paymentMethod:'UPI', paymentStatus:'Paid', channel:'INSTAGRAM', createdAt:'2024-10-10T10:05:00', items:[{ name:'Printed Kurti Set', variant:'M', qty:1, price:849 },{ name:'Extra Bag', variant:'', qty:1, price:50 }] },
  { id:'o3', orderNumber:'XIL-100322', customer:{ name:'Ananya Singh', phone:'+91 65432 10987', email:'ananya.singh@gmail.com' }, amount:2299, status:'In Transit', paymentMethod:'COD', paymentStatus:'Pending', channel:'WHATSAPP', createdAt:'2024-10-10T09:50:00', items:[{ name:'Handmade Silver Necklace', variant:'', qty:1, price:2299 }] },
  { id:'o4', orderNumber:'XIL-100321', customer:{ name:'Rahul Verma', phone:'+91 76543 21098', email:'rahul.verma@gmail.com' }, amount:1199, status:'Pending', paymentMethod:'UPI', paymentStatus:'Paid', channel:'INSTAGRAM', createdAt:'2024-10-10T09:30:00', items:[{ name:'Beaded Clutch Bag', variant:'Black', qty:1, price:1199 }] },
  { id:'o5', orderNumber:'XIL-100320', customer:{ name:'Simran Kaur', phone:'+91 43210 98765', email:'simran.kaur@gmail.com' }, amount:1699, status:'Out for Delivery', paymentMethod:'UPI', paymentStatus:'Paid', channel:'WHATSAPP', createdAt:'2024-10-10T09:10:00', items:[{ name:'Skincare Glow Combo', variant:'', qty:1, price:999 },{ name:'Scented Soy Candle', variant:'', qty:1, price:700 }] },
  { id:'o6', orderNumber:'XIL-100319', customer:{ name:'Meera Iyer', phone:'+91 19876 54321', email:'meera.iyer@gmail.com' }, amount:499, status:'Delivered', paymentMethod:'UPI', paymentStatus:'Paid', channel:'INSTAGRAM', createdAt:'2024-10-09T16:20:00', items:[{ name:'Chocolate Truffle Cake', variant:'', qty:1, price:499 }] },
  { id:'o7', orderNumber:'XIL-100318', customer:{ name:'Karan Mehta', phone:'+91 54321 09876', email:'karan.mehta@gmail.com' }, amount:2499, status:'Delivered', paymentMethod:'Card', paymentStatus:'Paid', channel:'WHATSAPP', createdAt:'2024-10-09T14:45:00', items:[{ name:'Handmade Silver Necklace', variant:'', qty:1, price:2499 }] },
  { id:'o8', orderNumber:'XIL-100317', customer:{ name:'Divya Nair', phone:'+91 98123 45678', email:'divya.nair@gmail.com' }, amount:849, status:'Cancelled', paymentMethod:'UPI', paymentStatus:'Pending', channel:'WHATSAPP', createdAt:'2024-10-09T12:00:00', items:[{ name:'Printed Kurti Set', variant:'S', qty:1, price:849 }] },
  { id:'o9', orderNumber:'XIL-100316', customer:{ name:'Vikram Joshi', phone:'+91 32109 87654', email:'vikram.joshi@gmail.com' }, amount:699, status:'Delivered', paymentMethod:'UPI', paymentStatus:'Paid', channel:'INSTAGRAM', createdAt:'2024-10-09T10:30:00', items:[{ name:'Embroidered Cushion Cover', variant:'Blue', qty:1, price:699 }] },
  { id:'o10',orderNumber:'XIL-100315', customer:{ name:'Pooja Gupta', phone:'+91 21098 76543', email:'pooja.gupta@gmail.com' }, amount:1499, status:'Refused', paymentMethod:'COD', paymentStatus:'Pending', channel:'WHATSAPP', createdAt:'2024-10-08T18:00:00', items:[{ name:'Floral Maxi Dress', variant:'Blue, L', qty:1, price:1499 }] },
]

export const conversations: Conversation[] = [
  { id:'cv1', contact:'Priya Sharma',  channel:'INSTAGRAM', lastMessage:"Hi! I wanted to know if you have this in size M?",    time:'10:30 AM', unread:2, status:'Open' },
  { id:'cv2', contact:'Neha Patel',    channel:'INSTAGRAM', lastMessage:"Do you have this dress in another color?",              time:'10:18 AM', unread:1, status:'Open' },
  { id:'cv3', contact:'Rahul Verma',   channel:'INSTAGRAM', lastMessage:"Thanks! Please share the payment link.",                time:'10:15 AM', unread:0, status:'Open' },
  { id:'cv4', contact:'Ananya Singh',  channel:'WHATSAPP',  lastMessage:"Where is my order? It's been 3 days!",                 time:'9:42 AM',  unread:3, status:'Open' },
  { id:'cv5', contact:'Karan Mehta',   channel:'WHATSAPP',  lastMessage:"Do you offer cash on delivery?",                       time:'9:15 AM',  unread:0, status:'Open' },
  { id:'cv6', contact:'Simran Kaur',   channel:'WHATSAPP',  lastMessage:"Can I get a discount on bulk order?",                  time:'8:50 AM',  unread:0, status:'Open' },
  { id:'cv7', contact:'Vikram Joshi',  channel:'INSTAGRAM', lastMessage:"Please share more pictures of this product.",          time:'8:30 AM',  unread:0, status:'Open' },
  { id:'cv8', contact:'Pooja Gupta',   channel:'WHATSAPP',  lastMessage:"Thank you so much! ❤",                                time:'Yesterday', unread:0, status:'Resolved' },
]

export const campaigns: Campaign[] = [
  { id:'cam1', name:'Summer Collection Launch', type:'Broadcast', channels:['INSTAGRAM','WHATSAPP'], status:'Active', sent:8231, openRate:48.2, clickRate:12.6, orders:236, revenue:78450, startDate:'2024-05-20' },
  { id:'cam2', name:'Abandoned Cart Reminder',  type:'Automated', channels:['WHATSAPP'],             status:'Active', sent:12542,openRate:53.1, clickRate:18.7, orders:342, revenue:91230, startDate:'2024-05-18' },
  { id:'cam3', name:"Mother's Day Special",     type:'Broadcast', channels:['INSTAGRAM','WHATSAPP'], status:'Completed', sent:10231, openRate:46.7, clickRate:13.2, orders:278, revenue:64980, startDate:'2024-05-05' },
  { id:'cam4', name:'New Customer Welcome',     type:'Automated', channels:['WHATSAPP'],             status:'Active', sent:6821, openRate:60.3, clickRate:21.4, orders:186, revenue:42320, startDate:'2024-05-01' },
  { id:'cam5', name:'Festival Sale Campaign',   type:'Broadcast', channels:['INSTAGRAM','WHATSAPP'], status:'Scheduled', sent:0, openRate:0, clickRate:0, orders:0, revenue:0, startDate:'2024-06-01' },
]

export const dashboardMetrics = {
  revenueToday: 12450,
  revenueSparkline: [8200, 9100, 7800, 10200, 11400, 9800, 12450],
  ordersToday: 28,
  ordersSparkline: [18, 22, 19, 25, 24, 21, 28],
  messagesTotal: 156,
  messagesSparkline: [180, 165, 172, 160, 170, 162, 156],
  conversionRate: 4.2,
  conversionSparkline: [3.4, 3.6, 3.9, 4.0, 3.8, 4.1, 4.2],
  topProducts: [
    { name:'Floral Maxi Dress',    orders:132, revenue:145200 },
    { name:'Handmade Necklace',    orders:98,  revenue:98900  },
    { name:'Chocolate Cake',       orders:87,  revenue:43500  },
    { name:'Skincare Combo',       orders:76,  revenue:38000  },
    { name:'Printed Kurti',        orders:65,  revenue:32500  },
  ],
}
