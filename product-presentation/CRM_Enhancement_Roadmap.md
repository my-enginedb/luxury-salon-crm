# Luxury Salon CRM — Enhancement Roadmap

## Phase 1: Security & Access Control (Priority: Critical)

**Timeline**: 2-3 weeks
**Prerequisite for**: Production deployment

| Enhancement | Description | Effort |
|------------|-------------|--------|
| User Authentication | Supabase Auth with email/password and OTP login | Medium |
| Role-Based Access Control | Owner, Manager, Receptionist, Stylist roles with permission matrix | Medium |
| Row-Level Security | Enable RLS policies on all `salon_*` tables, enforce tenant + role | Medium |
| Session Management | Auto-logout, session timeout, concurrent login handling | Low |
| Audit Trail | Log who changed what, when (insert/update/delete tracking) | Medium |

**Business Impact**: Required before any client-facing deployment. Protects client PII, prevents unauthorised access, and meets basic data protection standards.

---

## Phase 2: Dashboard & Revenue Visibility (Priority: High)

**Timeline**: 1-2 weeks
**Depends on**: Phase 1 (optional — can be built in parallel)

| Enhancement | Description | Effort |
|------------|-------------|--------|
| Revenue Summary Cards | Today's revenue, week-to-date, month-to-date on the dashboard | Low |
| Payment Method Breakdown | Cash/Card/UPI split on dashboard | Low |
| Top Services Widget | Most-booked services this week/month | Low |
| Staff Utilisation | Percentage of available hours booked per stylist | Medium |
| Client Acquisition | New clients this week/month count | Low |

**Business Impact**: Owner sees financial health at a glance without navigating to Reports. Reduces time to actionable insight.

---

## Phase 3: Client Communication (Priority: High)

**Timeline**: 3-4 weeks
**Depends on**: Phase 1

| Enhancement | Description | Effort |
|------------|-------------|--------|
| WhatsApp Business API Integration | Appointment confirmations and reminders via WhatsApp | High |
| SMS Gateway Fallback | SMS for clients without WhatsApp | Medium |
| Appointment Reminder Automation | Auto-send reminders 24h and 2h before appointment | Medium |
| No-Show Follow-up | Automated message after no-show with rebooking link | Medium |
| Birthday/Anniversary Messages | Auto-send personalised greetings | Low |

**Business Impact**: Reduces no-show rate (industry average: 15-20% reduction with reminders). Improves client retention through proactive communication.

---

## Phase 4: Online Booking & Client Portal (Priority: Medium)

**Timeline**: 4-6 weeks
**Depends on**: Phase 1, Phase 3

| Enhancement | Description | Effort |
|------------|-------------|--------|
| Client-Facing Booking Page | Public booking URL with service, staff, and time selection | High |
| Availability Engine | Real-time slot availability based on staff schedules | High |
| Booking Confirmation Flow | Auto-confirm or manual approval by receptionist | Medium |
| Client Login Portal | Clients view their appointment history, upcoming bookings | Medium |
| Cancellation/Rescheduling | Client self-service cancellation with policy enforcement | Medium |

**Business Impact**: Enables 24/7 booking without phone calls. Reduces receptionist workload. Modern client experience.

---

## Phase 5: Financial Enhancements (Priority: Medium)

**Timeline**: 2-3 weeks
**Depends on**: Phase 1

| Enhancement | Description | Effort |
|------------|-------------|--------|
| Data Export (CSV/Excel) | Export reports, client lists, invoice data for accountants | Low |
| Print-Ready Invoices | Thermal printer and A4 invoice layouts | Medium |
| Payment Gateway Integration | Razorpay/Paytm for online payments | Medium |
| Expense Tracking | Record salon expenses (rent, supplies, utilities) | Medium |
| Profit & Loss Reports | Revenue minus expenses, by branch/firm/period | Medium |

**Business Impact**: Streamlines accounting workflows, enables online payment collection, provides complete financial picture.

---

## Phase 6: Loyalty & Packages (Priority: Medium)

**Timeline**: 3-4 weeks
**Depends on**: Phase 1, Phase 5

| Enhancement | Description | Effort |
|------------|-------------|--------|
| Loyalty Points Programme | Points per visit/spend, redeemable for services | Medium |
| Service Packages | Pre-paid bundles (e.g., "10 Haircuts" or "Bridal Package") | Medium |
| Gift Cards | Digital gift cards with unique codes, balance tracking | Medium |
| Membership Tiers | Silver/Gold/Platinum based on annual spend | Medium |
| Referral Programme | Track and reward client referrals | Low |

**Business Impact**: Increases client retention and lifetime value. Pre-paid packages improve cash flow predictability.

---

## Phase 7: Advanced Scheduling (Priority: Low)

**Timeline**: 2-3 weeks
**Depends on**: Phase 1

| Enhancement | Description | Effort |
|------------|-------------|--------|
| Recurring Appointments | Weekly/bi-weekly/monthly repeat bookings | Medium |
| Drag-and-Drop Rescheduling | Drag appointment blocks on calendar to reschedule | Medium |
| Room/Equipment Management | Assign rooms, chairs, or equipment to appointments | Medium |
| Staff Availability Calendar | Staff set their own availability windows | Medium |
| Waitlist Management | Clients join waitlist when preferred slots are full | Medium |

**Business Impact**: Improves scheduling efficiency, reduces manual rebooking work, better resource utilisation.

---

## Phase 8: Mobile & Accessibility (Priority: Low)

**Timeline**: 4-6 weeks
**Depends on**: Phase 1

| Enhancement | Description | Effort |
|------------|-------------|--------|
| Progressive Web App (PWA) | Install on phone home screen, offline basic access | Medium |
| Mobile-Optimised Views | Dedicated mobile layouts for appointment booking, check-in | High |
| Push Notifications | Real-time alerts for new bookings, cancellations | Medium |
| Multi-Language Support | Hindi and Marathi alongside English | High |
| Dark/Light Theme Toggle | User preference for display theme | Low |

**Business Impact**: Improves usability for staff on the salon floor. Broader accessibility for non-English-speaking staff.

---

## Phase 9: Intelligence & Automation (Priority: Future)

**Timeline**: 4-8 weeks
**Depends on**: Phase 1-6

| Enhancement | Description | Effort |
|------------|-------------|--------|
| Smart Scheduling | AI-suggested optimal time slots based on history | High |
| Client Segmentation | Auto-categorise clients (VIP, at-risk, new, dormant) | Medium |
| Revenue Forecasting | Predict next month's revenue from booking patterns | High |
| Auto-Reorder Alerts | Notify when stock predicted to run out in X days | Medium |
| Staff Commission Auto-Calculate | Monthly commission reports ready for payroll | Medium |

**Business Impact**: Moves from reactive to predictive management. Reduces manual analysis and planning time.

---

## Implementation Priority Matrix

```
                        HIGH IMPACT
                            │
         Phase 2            │          Phase 1
     (Dashboard)            │      (Auth & Security)
                            │
   ─────────────────────────┼─────────────────────────
                            │
         Phase 7            │          Phase 3
    (Scheduling)            │     (Communication)
                            │
                        LOW IMPACT
                            │
         Phase 8            │          Phase 4
       (Mobile)             │     (Online Booking)
                            │
   ─────────────────────────┼─────────────────────────
                            │
         Phase 9            │          Phase 5
    (Intelligence)          │      (Financial)
                            │
                            │          Phase 6
                            │     (Loyalty)
                            │
         LOW EFFORT ────────┼──────── HIGH EFFORT
```

---

## Cost Estimation Summary

| Phase | Estimated Effort | Approximate Timeline |
|-------|-----------------|---------------------|
| Phase 1: Security | 80-120 hours | 2-3 weeks |
| Phase 2: Dashboard | 30-50 hours | 1-2 weeks |
| Phase 3: Communication | 100-150 hours | 3-4 weeks |
| Phase 4: Online Booking | 150-200 hours | 4-6 weeks |
| Phase 5: Financial | 80-120 hours | 2-3 weeks |
| Phase 6: Loyalty | 100-150 hours | 3-4 weeks |
| Phase 7: Scheduling | 80-120 hours | 2-3 weeks |
| Phase 8: Mobile | 150-200 hours | 4-6 weeks |
| Phase 9: Intelligence | 150-250 hours | 4-8 weeks |
| **Total** | **920-1360 hours** | **25-39 weeks** |

*Estimates assume a single developer. Parallel development with 2-3 developers reduces calendar time proportionally.*

---

## Recommended First 90 Days

1. **Weeks 1-3**: Phase 1 — Authentication and access control
2. **Weeks 2-3**: Phase 2 — Dashboard revenue widgets (parallel with Phase 1)
3. **Weeks 4-7**: Phase 3 — WhatsApp/SMS integration
4. **Weeks 8-12**: Phase 4 — Online booking portal

This sequence delivers a production-ready, client-communicating system within 3 months.
