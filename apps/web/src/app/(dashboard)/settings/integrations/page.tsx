'use client'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { PageHeader } from '@/components/ui/PageHeader'
import { MessageCircle, CreditCard, Truck } from 'lucide-react'

const integrations = [
  {
    id: 'whatsapp',
    name: 'WhatsApp Business',
    desc: 'Receive and send WhatsApp messages',
    icon: MessageCircle, iconBg: 'bg-green-100', iconColor: 'text-green-600',
    connected: false, connectedInfo: null
  },
  {
    id: 'instagram',
    name: 'Instagram Business',
    desc: 'Connect your Instagram account to receive DMs and comments',
    icon: MessageCircle, iconBg: 'bg-pink-100', iconColor: 'text-pink-600',
    connected: false, connectedInfo: null
  },
  {
    id: 'cashfree',
    name: 'Cashfree Payments',
    desc: 'Accept UPI, cards, netbanking and more',
    icon: CreditCard, iconBg: 'bg-blue-100', iconColor: 'text-blue-600',
    connected: false, connectedInfo: null,
    hasForm: true
  },
  {
    id: 'porter',
    name: 'Porter Delivery',
    desc: 'Hyperlocal delivery for your orders',
    icon: Truck, iconBg: 'bg-orange-100', iconColor: 'text-orange-600',
    connected: false, connectedInfo: null,
    comingSoon: true
  }
]

export default function SettingsIntegrationsPage() {
  return (
    <div>
      <PageHeader title="Settings" />

      <Tabs defaultValue="integrations">
        <TabsList className="mb-6">
          <TabsTrigger value="integrations">Integrations</TabsTrigger>
          <TabsTrigger value="organization">Organization</TabsTrigger>
          <TabsTrigger value="team">Team</TabsTrigger>
          <TabsTrigger value="billing">Billing</TabsTrigger>
        </TabsList>

        <TabsContent value="integrations" className="max-w-2xl">
          <p className="text-sm text-muted-foreground mb-6">Connect your channels and payment provider</p>
          <div className="space-y-4">
            {integrations.map(intg => (
              <Card key={intg.id}>
                <CardContent className="p-5">
                  <div className="flex items-center gap-4">
                    <div className={`w-11 h-11 rounded-xl ${intg.iconBg} flex items-center justify-center shrink-0`}>
                      <intg.icon size={20} className={intg.iconColor} />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-sm">{intg.name}</p>
                      <p className="text-xs text-muted-foreground">{intg.desc}</p>
                    </div>
                    <div className="shrink-0">
                      {intg.comingSoon ? (
                        <Badge variant="outline" className="text-xs text-muted-foreground">Coming soon</Badge>
                      ) : intg.connected ? (
                        <div className="flex flex-col items-end gap-1">
                          <div className="flex items-center gap-1.5">
                            <div className="w-2 h-2 rounded-full bg-green-500" />
                            <span className="text-sm text-green-600">Connected</span>
                          </div>
                          <Button variant="outline" size="sm" className="text-xs h-7 text-destructive border-destructive">Disconnect</Button>
                        </div>
                      ) : (
                        <Button size="sm">Connect</Button>
                      )}
                    </div>
                  </div>
                  {intg.hasForm && !intg.connected && (
                    <div className="mt-4 grid grid-cols-2 gap-3">
                      <Input placeholder="App ID" className="h-8 text-sm" />
                      <Input placeholder="Secret Key" type="password" className="h-8 text-sm" />
                      <Button variant="outline" size="sm" className="col-span-2">Connect & Test</Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="organization">
          <div className="max-w-2xl">
            <Card>
              <CardContent className="p-6 space-y-4">
                <p className="text-sm font-medium">Organization settings are available in the Organization section</p>
                <Button variant="outline" size="sm">Go to Organization Settings</Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="team">
          <div className="max-w-2xl">
            <Card>
              <CardContent className="p-6">
                <p className="text-sm text-muted-foreground">Team management — invite and manage your store staff</p>
                <Button size="sm" className="mt-4">+ Invite Team Member</Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="billing">
          <div className="max-w-2xl">
            <Card>
              <CardContent className="p-6">
                <p className="font-medium">Current Plan: <Badge>Starter</Badge></p>
                <p className="text-sm text-muted-foreground mt-2">Upgrade to unlock more features</p>
                <Button className="mt-4">Upgrade Plan</Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
