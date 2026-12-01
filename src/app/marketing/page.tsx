"use client";

import { Megaphone, Gift, MessageSquare } from "lucide-react";

export default function MarketingPage() {
  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Marketing</h1>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="flex items-start gap-4 rounded-xl border border-border bg-card p-5">
          <Megaphone className="h-8 w-8 text-[#c8a45c]" />
          <div>
            <h3 className="font-semibold">Campaigns</h3>
            <p className="mt-1 text-sm text-muted-foreground">SMS & WhatsApp campaigns for promotions</p>
          </div>
        </div>
        <div className="flex items-start gap-4 rounded-xl border border-border bg-card p-5">
          <Gift className="h-8 w-8 text-[#c8a45c]" />
          <div>
            <h3 className="font-semibold">Packages</h3>
            <p className="mt-1 text-sm text-muted-foreground">Create and manage service packages</p>
          </div>
        </div>
        <div className="flex items-start gap-4 rounded-xl border border-border bg-card p-5">
          <MessageSquare className="h-8 w-8 text-[#c8a45c]" />
          <div>
            <h3 className="font-semibold">Feedback</h3>
            <p className="mt-1 text-sm text-muted-foreground">Post-service feedback collection</p>
          </div>
        </div>
      </div>
      <div className="mt-8 rounded-xl border border-dashed border-border bg-muted/30 p-10 text-center">
        <p className="text-muted-foreground">Marketing tools — coming next</p>
      </div>
    </div>
  );
}
