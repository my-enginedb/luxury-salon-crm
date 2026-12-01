"use client";

import { Megaphone, Gift, MessageSquare, Construction } from "lucide-react";

export default function MarketingPage() {
  return (
    <div>
      <div className="mb-6 flex items-center gap-3">
        <h1 className="text-2xl font-bold">Marketing</h1>
        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
          Coming Soon
        </span>
      </div>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="flex items-start gap-4 rounded-xl border border-border bg-card p-5">
          <Megaphone className="h-8 w-8 text-gold-700" />
          <div>
            <h3 className="font-semibold">Campaigns</h3>
            <p className="mt-1 text-sm text-muted-foreground">SMS & WhatsApp campaigns for promotions</p>
          </div>
        </div>
        <div className="flex items-start gap-4 rounded-xl border border-border bg-card p-5">
          <Gift className="h-8 w-8 text-gold-700" />
          <div>
            <h3 className="font-semibold">Packages</h3>
            <p className="mt-1 text-sm text-muted-foreground">Create and manage service packages</p>
          </div>
        </div>
        <div className="flex items-start gap-4 rounded-xl border border-border bg-card p-5">
          <MessageSquare className="h-8 w-8 text-gold-700" />
          <div>
            <h3 className="font-semibold">Feedback</h3>
            <p className="mt-1 text-sm text-muted-foreground">Post-service feedback collection</p>
          </div>
        </div>
      </div>
      <div className="mt-8 flex flex-col items-center gap-3 rounded-xl border border-dashed border-border bg-muted/30 p-10 text-center">
        <Construction className="h-10 w-10 text-muted-foreground/50" />
        <p className="text-muted-foreground">Marketing tools are under development</p>
      </div>
    </div>
  );
}
