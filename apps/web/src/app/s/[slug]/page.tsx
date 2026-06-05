'use client'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { formatCurrency } from '@/lib/utils'
import { ShoppingBag, Shield, RotateCcw, Truck, Minus, Plus } from 'lucide-react'

const mockProduct = {
  name: 'Floral Kurta Set',
  description: 'Beautiful hand-embroidered kurta set made from pure cotton. Perfect for festive occasions and daily wear. Available in multiple sizes.',
  price: 1299,
  comparePrice: 1999,
  images: [],
  variants: [
    { name: 'Size', options: ['XS', 'S', 'M', 'L', 'XL', 'XXL'] }
  ]
}

const STEPS = ['phone', 'otp', 'address', 'payment'] as const
type Step = typeof STEPS[number]

export default function StorefrontPage({ params }: { params: { slug: string } }) {
  const [qty, setQty] = useState(1)
  const [selectedVariant, setSelectedVariant] = useState('M')
  const [sheetOpen, setSheetOpen] = useState(false)
  const [step, setStep] = useState<Step>('phone')
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [otpSent, setOtpSent] = useState(false)

  const discount = Math.round((1 - mockProduct.price / mockProduct.comparePrice) * 100)

  const sendOTP = () => {
    setOtpSent(true)
    setStep('otp')
  }

  const verifyOTP = () => setStep('address')
  const saveAddress = () => setStep('payment')

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-sm mx-auto px-4 pb-8">
        <div className="py-4 text-center">
          <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold mx-auto mb-2">S</div>
          <p className="text-base font-semibold">Priya Fashion House</p>
          <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
            <Shield size={12} />Secure checkout
          </p>
        </div>

        <div className="aspect-square w-full bg-muted rounded-xl mb-4 flex items-center justify-center">
          <p className="text-muted-foreground text-sm">Product Image</p>
        </div>

        <h1 className="text-xl font-semibold mb-2">{mockProduct.name}</h1>

        <div className="flex items-center gap-3 mb-3">
          <span className="text-2xl font-bold text-primary">{formatCurrency(mockProduct.price)}</span>
          <span className="text-sm text-muted-foreground line-through">{formatCurrency(mockProduct.comparePrice)}</span>
          <Badge className="bg-green-100 text-green-700 hover:bg-green-100 text-xs">{discount}% off</Badge>
        </div>

        <p className="text-sm text-muted-foreground mb-4 line-clamp-3">{mockProduct.description}</p>

        <div className="mb-4">
          <p className="text-sm font-medium mb-2">Size</p>
          <div className="flex flex-wrap gap-2">
            {mockProduct.variants[0].options.map(size => (
              <button
                key={size}
                onClick={() => setSelectedVariant(size)}
                className={`px-3 py-1.5 rounded-md border text-sm transition-colors ${
                  selectedVariant === size
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border hover:border-primary'
                }`}
              >
                {size}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-4 mb-6">
          <Button variant="outline" size="icon" onClick={() => setQty(Math.max(1, qty - 1))}><Minus size={16} /></Button>
          <span className="text-lg font-semibold w-8 text-center">{qty}</span>
          <Button variant="outline" size="icon" onClick={() => setQty(qty + 1)}><Plus size={16} /></Button>
        </div>

        <Button className="w-full" size="lg" onClick={() => setSheetOpen(true)}>
          <ShoppingBag size={18} />Buy Now — {formatCurrency(mockProduct.price * qty)}
        </Button>

        <div className="flex items-center justify-center gap-6 mt-6 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><Shield size={12} />Secure payment</span>
          <span className="flex items-center gap-1"><RotateCcw size={12} />Easy returns</span>
          <span className="flex items-center gap-1"><Truck size={12} />Fast delivery</span>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-8">Powered by Squiggly</p>
      </div>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="bottom" className="rounded-t-2xl max-h-[85vh] overflow-auto">
          <div className="max-w-sm mx-auto pt-4">
            {step === 'phone' && (
              <div className="space-y-4">
                <h2 className="text-lg font-semibold">Enter your phone</h2>
                <div className="flex">
                  <span className="flex items-center px-3 border border-r-0 rounded-l-md bg-muted text-sm">+91</span>
                  <Input
                    className="rounded-l-none"
                    placeholder="98765 43210"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    maxLength={10}
                  />
                </div>
                <Button className="w-full" onClick={sendOTP} disabled={phone.length !== 10}>
                  Get OTP
                </Button>
              </div>
            )}

            {step === 'otp' && (
              <div className="space-y-4">
                <h2 className="text-lg font-semibold">Verify OTP</h2>
                <p className="text-sm text-muted-foreground">OTP sent to +91 {phone}</p>
                <Input
                  placeholder="Enter 6-digit OTP"
                  value={otp}
                  onChange={e => setOtp(e.target.value)}
                  maxLength={6}
                  className="tracking-widest text-center text-lg"
                />
                <Button className="w-full" onClick={verifyOTP} disabled={otp.length !== 6}>
                  Verify & Continue
                </Button>
              </div>
            )}

            {step === 'address' && (
              <div className="space-y-4">
                <h2 className="text-lg font-semibold">Delivery Address</h2>
                <div className="space-y-3">
                  <div><Label>Name</Label><Input placeholder="Full name" /></div>
                  <div><Label>Address</Label><Input placeholder="House/Flat/Block No." /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>City</Label><Input placeholder="Bengaluru" /></div>
                    <div><Label>Pincode</Label><Input placeholder="560001" maxLength={6} /></div>
                  </div>
                  <div><Label>State</Label><Input placeholder="Karnataka" /></div>
                </div>
                <Button className="w-full" onClick={saveAddress}>Save & Continue</Button>
              </div>
            )}

            {step === 'payment' && (
              <div className="space-y-4">
                <h2 className="text-lg font-semibold">Payment</h2>
                <div className="border rounded-lg p-4 flex items-center justify-between cursor-pointer hover:bg-muted/50">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 text-xs font-bold">UPI</div>
                    <span className="text-sm font-medium">Pay via UPI</span>
                  </div>
                  <Badge variant="outline" className="text-xs">Recommended</Badge>
                </div>
                <div className="bg-muted rounded-lg p-3 space-y-1 text-sm">
                  <div className="flex justify-between"><span className="text-muted-foreground">Item</span><span>{mockProduct.name}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Qty</span><span>{qty}</span></div>
                  <Separator className="my-2" />
                  <div className="flex justify-between font-bold"><span>Total</span><span>{formatCurrency(mockProduct.price * qty)}</span></div>
                </div>
                <Button className="w-full" size="lg">Pay {formatCurrency(mockProduct.price * qty)}</Button>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
