#!/usr/bin/env python3
"""Build the Luxury Salon CRM product presentation PPTX."""

import os
from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

SCREENSHOTS = "/Users/hrishabhchawla/DEV - SALOON/product-presentation/assets/screenshots"
OUTPUT = "/Users/hrishabhchawla/DEV - SALOON/product-presentation/CRM_Product_Demonstration.pptx"

# Brand colours
GOLD = RGBColor(0xD4, 0xAF, 0x37)
DARK_BG = RGBColor(0x1A, 0x1A, 0x2E)
DARKER_BG = RGBColor(0x0F, 0x0F, 0x1A)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
LIGHT_GRAY = RGBColor(0xCC, 0xCC, 0xCC)
MUTED = RGBColor(0x99, 0x99, 0x99)
ACCENT_GREEN = RGBColor(0x4E, 0xC9, 0xB0)
ACCENT_BLUE = RGBColor(0x56, 0x9C, 0xD6)

SLIDE_WIDTH = Inches(13.333)
SLIDE_HEIGHT = Inches(7.5)


def set_slide_bg(slide, color):
    bg = slide.background
    fill = bg.fill
    fill.solid()
    fill.fore_color.rgb = color


def add_text_box(slide, left, top, width, height, text, font_size=18,
                 color=WHITE, bold=False, alignment=PP_ALIGN.LEFT, font_name="Calibri"):
    txBox = slide.shapes.add_textbox(left, top, width, height)
    tf = txBox.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = text
    p.font.size = Pt(font_size)
    p.font.color.rgb = color
    p.font.bold = bold
    p.font.name = font_name
    p.alignment = alignment
    return txBox


def add_bullet_list(slide, left, top, width, height, items, font_size=16,
                    color=WHITE, bullet_color=GOLD):
    txBox = slide.shapes.add_textbox(left, top, width, height)
    tf = txBox.text_frame
    tf.word_wrap = True
    for i, item in enumerate(items):
        if i == 0:
            p = tf.paragraphs[0]
        else:
            p = tf.add_paragraph()
        p.text = item
        p.font.size = Pt(font_size)
        p.font.color.rgb = color
        p.font.name = "Calibri"
        p.space_after = Pt(8)
        p.level = 0
    return txBox


def add_gold_line(slide, left, top, width):
    shape = slide.shapes.add_shape(
        MSO_SHAPE.RECTANGLE, left, top, width, Pt(2)
    )
    shape.fill.solid()
    shape.fill.fore_color.rgb = GOLD
    shape.line.fill.background()
    return shape


def add_screenshot(slide, img_path, left, top, width, height=None):
    if os.path.exists(img_path):
        if height:
            pic = slide.shapes.add_picture(img_path, left, top, width, height)
        else:
            pic = slide.shapes.add_picture(img_path, left, top, width)
        return pic
    return None


def build_presentation():
    prs = Presentation()
    prs.slide_width = SLIDE_WIDTH
    prs.slide_height = SLIDE_HEIGHT

    # Use blank layout
    blank_layout = prs.slide_layouts[6]

    # ========== SLIDE 1: Title ==========
    slide = prs.slides.add_slide(blank_layout)
    set_slide_bg(slide, DARKER_BG)

    add_gold_line(slide, Inches(1.5), Inches(2.8), Inches(10))

    add_text_box(slide, Inches(1.5), Inches(1.2), Inches(10), Inches(1.5),
                 "LUXURY SALON CRM", font_size=48, color=GOLD, bold=True,
                 alignment=PP_ALIGN.CENTER)

    add_text_box(slide, Inches(1.5), Inches(3.2), Inches(10), Inches(1),
                 "Complete Salon Management System", font_size=28,
                 color=WHITE, alignment=PP_ALIGN.CENTER)

    add_text_box(slide, Inches(1.5), Inches(4.2), Inches(10), Inches(0.8),
                 "Multi-Branch  |  Multi-Firm  |  GST-Compliant  |  Indian Market Ready",
                 font_size=18, color=MUTED, alignment=PP_ALIGN.CENTER)

    add_gold_line(slide, Inches(1.5), Inches(5.2), Inches(10))

    add_text_box(slide, Inches(1.5), Inches(5.8), Inches(10), Inches(0.6),
                 "Product Demonstration & Technical Overview",
                 font_size=16, color=MUTED, alignment=PP_ALIGN.CENTER)

    add_text_box(slide, Inches(1.5), Inches(6.4), Inches(10), Inches(0.6),
                 "December 2026",
                 font_size=14, color=MUTED, alignment=PP_ALIGN.CENTER)

    # ========== SLIDE 2: Agenda ==========
    slide = prs.slides.add_slide(blank_layout)
    set_slide_bg(slide, DARK_BG)

    add_text_box(slide, Inches(0.8), Inches(0.4), Inches(5), Inches(0.8),
                 "AGENDA", font_size=36, color=GOLD, bold=True)
    add_gold_line(slide, Inches(0.8), Inches(1.2), Inches(4))

    agenda_items = [
        ("01", "Executive Summary & Key Differentiators"),
        ("02", "Technology Stack & Architecture"),
        ("03", "Module Walkthrough with Live Screenshots"),
        ("04", "Indian Compliance & Multi-Firm Billing"),
        ("05", "Competitive Analysis"),
        ("06", "Enhancement Roadmap"),
        ("07", "Pricing & Engagement Model"),
    ]

    y = Inches(1.8)
    for num, title in agenda_items:
        add_text_box(slide, Inches(1.2), y, Inches(1), Inches(0.5),
                     num, font_size=24, color=GOLD, bold=True)
        add_text_box(slide, Inches(2.2), y, Inches(9), Inches(0.5),
                     title, font_size=20, color=WHITE)
        y += Inches(0.7)

    # ========== SLIDE 3: Executive Summary ==========
    slide = prs.slides.add_slide(blank_layout)
    set_slide_bg(slide, DARK_BG)

    add_text_box(slide, Inches(0.8), Inches(0.4), Inches(8), Inches(0.8),
                 "EXECUTIVE SUMMARY", font_size=36, color=GOLD, bold=True)
    add_gold_line(slide, Inches(0.8), Inches(1.2), Inches(4))

    add_text_box(slide, Inches(0.8), Inches(1.6), Inches(11.5), Inches(1),
                 "A purpose-built salon management system designed for the operational "
                 "reality of Indian premium salons — multiple firms, multiple branches, "
                 "GST compliance, and colour-formula tracking.",
                 font_size=18, color=LIGHT_GRAY)

    # KPI boxes
    kpis = [
        ("10", "Integrated\nModules"),
        ("2", "Branches\nSupported"),
        ("5", "Billing\nFirms"),
        ("3", "GST-Registered\nEntities"),
    ]

    x = Inches(0.8)
    for number, label in kpis:
        shape = slide.shapes.add_shape(
            MSO_SHAPE.ROUNDED_RECTANGLE, x, Inches(3), Inches(2.7), Inches(1.8)
        )
        shape.fill.solid()
        shape.fill.fore_color.rgb = RGBColor(0x25, 0x25, 0x3A)
        shape.line.color.rgb = RGBColor(0x3A, 0x3A, 0x50)
        shape.line.width = Pt(1)

        tf = shape.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        p.text = number
        p.font.size = Pt(40)
        p.font.color.rgb = GOLD
        p.font.bold = True
        p.font.name = "Calibri"
        p.alignment = PP_ALIGN.CENTER

        p2 = tf.add_paragraph()
        p2.text = label
        p2.font.size = Pt(14)
        p2.font.color.rgb = LIGHT_GRAY
        p2.font.name = "Calibri"
        p2.alignment = PP_ALIGN.CENTER

        x += Inches(3)

    # Key features list
    add_text_box(slide, Inches(0.8), Inches(5.2), Inches(5.5), Inches(0.5),
                 "Key Capabilities", font_size=20, color=WHITE, bold=True)

    features_left = [
        "Appointment calendar with day/week/staff views",
        "Client profiles with colour formula history",
        "Multi-firm GST-compliant invoicing",
        "Staff management with commission tracking",
    ]
    features_right = [
        "Real-time inventory with low-stock alerts",
        "Revenue, GST & performance reports",
        "Attendance tracking with leave management",
        "Multi-branch with branch-level filtering",
    ]

    add_bullet_list(slide, Inches(0.8), Inches(5.7), Inches(5.5), Inches(1.5),
                    features_left, font_size=14, color=LIGHT_GRAY)
    add_bullet_list(slide, Inches(6.8), Inches(5.7), Inches(5.5), Inches(1.5),
                    features_right, font_size=14, color=LIGHT_GRAY)

    # ========== SLIDE 4: Tech Stack ==========
    slide = prs.slides.add_slide(blank_layout)
    set_slide_bg(slide, DARK_BG)

    add_text_box(slide, Inches(0.8), Inches(0.4), Inches(8), Inches(0.8),
                 "TECHNOLOGY STACK", font_size=36, color=GOLD, bold=True)
    add_gold_line(slide, Inches(0.8), Inches(1.2), Inches(4))

    stack_items = [
        ("Frontend", "Next.js 16 (React 19, TypeScript)", "Server-side rendering, Partial Prerender for instant loads"),
        ("Styling", "Tailwind CSS v4 + shadcn/ui", "Dark luxury theme, fully responsive, accessible components"),
        ("Database", "Supabase (PostgreSQL)", "Managed cloud database, real-time capable, automatic backups"),
        ("API Layer", "Next.js API Routes", "RESTful endpoints with server-side validation"),
        ("Hosting", "Vercel / Self-hosted", "Auto-scaling, CDN, edge functions, 99.99% uptime"),
        ("Version Control", "GitHub (Private)", "Full source code ownership, CI/CD ready"),
    ]

    y = Inches(1.8)
    for label, tech, desc in stack_items:
        # Label
        add_text_box(slide, Inches(0.8), y, Inches(2.2), Inches(0.4),
                     label, font_size=16, color=GOLD, bold=True)
        # Tech
        add_text_box(slide, Inches(3.2), y, Inches(4), Inches(0.4),
                     tech, font_size=16, color=WHITE, bold=True)
        # Desc
        add_text_box(slide, Inches(7.5), y, Inches(5), Inches(0.4),
                     desc, font_size=14, color=MUTED)
        y += Inches(0.75)

    # Architecture highlights
    add_text_box(slide, Inches(0.8), Inches(6), Inches(11.5), Inches(0.5),
                 "Architecture Highlights", font_size=20, color=WHITE, bold=True)

    arch_items = [
        "Multi-tenant isolation (tenant_id on every table) — ready for multiple salon brands",
        "Paise-precision accounting — all money stored as integers, zero rounding errors",
        "IST-aware date handling — all operations use Asia/Kolkata timezone",
        "Partial Prerender — pages load instantly with streaming server-side rendering",
    ]
    add_bullet_list(slide, Inches(0.8), Inches(6.4), Inches(11.5), Inches(1),
                    arch_items, font_size=13, color=LIGHT_GRAY)

    # ========== SLIDE 5: Dashboard / Appointments ==========
    slide = prs.slides.add_slide(blank_layout)
    set_slide_bg(slide, DARK_BG)

    add_text_box(slide, Inches(0.8), Inches(0.4), Inches(8), Inches(0.8),
                 "APPOINTMENTS & CALENDAR", font_size=36, color=GOLD, bold=True)
    add_gold_line(slide, Inches(0.8), Inches(1.2), Inches(4))

    add_text_box(slide, Inches(0.8), Inches(1.4), Inches(4.5), Inches(0.6),
                 "Central scheduling hub for all salon operations",
                 font_size=16, color=LIGHT_GRAY)

    features = [
        "Day & week calendar views with staff columns",
        "Real-time status tracking (Upcoming → Checked In → Completed)",
        "Status counters: Bookings, Upcoming, In Service, etc.",
        "Walk-in support with firm selector",
        "Double-booking prevention",
        "Global client search by name or phone",
        "Colour-coded staff identification",
    ]
    add_bullet_list(slide, Inches(0.8), Inches(2.2), Inches(4.5), Inches(3),
                    features, font_size=13, color=LIGHT_GRAY)

    img_day = os.path.join(SCREENSHOTS, "dashboard", "appointments-day-view.jpg")
    add_screenshot(slide, img_day, Inches(5.8), Inches(1.4), Inches(7), Inches(5.5))

    # ========== SLIDE 6: Clients ==========
    slide = prs.slides.add_slide(blank_layout)
    set_slide_bg(slide, DARK_BG)

    add_text_box(slide, Inches(0.8), Inches(0.4), Inches(8), Inches(0.8),
                 "CLIENT MANAGEMENT", font_size=36, color=GOLD, bold=True)
    add_gold_line(slide, Inches(0.8), Inches(1.2), Inches(4))

    add_text_box(slide, Inches(0.8), Inches(1.4), Inches(4.5), Inches(0.6),
                 "Complete client history with colour formula tracking",
                 font_size=16, color=LIGHT_GRAY)

    features = [
        "Searchable client database with pagination",
        "Full client profile with editable details",
        "Visit history with services and pricing",
        "Hair colour/product history per client",
        "Invoice history linked to client",
        "KPI cards: visits, spend, products used",
        "Duplicate phone number detection",
        "+91 phone format validation & display",
    ]
    add_bullet_list(slide, Inches(0.8), Inches(2.2), Inches(4.5), Inches(3),
                    features, font_size=13, color=LIGHT_GRAY)

    img = os.path.join(SCREENSHOTS, "clients", "client-detail-profile.jpg")
    add_screenshot(slide, img, Inches(5.8), Inches(1.4), Inches(7), Inches(5.5))

    # ========== SLIDE 7: Services ==========
    slide = prs.slides.add_slide(blank_layout)
    set_slide_bg(slide, DARK_BG)

    add_text_box(slide, Inches(0.8), Inches(0.4), Inches(8), Inches(0.8),
                 "SERVICES CATALOG", font_size=36, color=GOLD, bold=True)
    add_gold_line(slide, Inches(0.8), Inches(1.2), Inches(4))

    add_text_box(slide, Inches(0.8), Inches(1.4), Inches(4.5), Inches(0.6),
                 "Manage the complete menu with GST-compliant categorisation",
                 font_size=16, color=LIGHT_GRAY)

    features = [
        "Service categories with SAC codes",
        "Name, duration, price per service",
        "Active/inactive toggle without deletion",
        "Pricing flows automatically to POS",
        "Category-level GST rate configuration",
    ]
    add_bullet_list(slide, Inches(0.8), Inches(2.2), Inches(4.5), Inches(2.5),
                    features, font_size=13, color=LIGHT_GRAY)

    img = os.path.join(SCREENSHOTS, "services", "services-catalog.jpg")
    add_screenshot(slide, img, Inches(5.8), Inches(1.4), Inches(7), Inches(5.5))

    # ========== SLIDE 8: Staff ==========
    slide = prs.slides.add_slide(blank_layout)
    set_slide_bg(slide, DARK_BG)

    add_text_box(slide, Inches(0.8), Inches(0.4), Inches(8), Inches(0.8),
                 "STAFF & ROSTER MANAGEMENT", font_size=36, color=GOLD, bold=True)
    add_gold_line(slide, Inches(0.8), Inches(1.2), Inches(4))

    add_text_box(slide, Inches(0.8), Inches(1.4), Inches(4.5), Inches(0.6),
                 "Employee management with compensation tracking",
                 font_size=16, color=LIGHT_GRAY)

    features = [
        "Staff profiles with role, branch, firm assignment",
        "Commission percentage per staff member",
        "Basic salary tracking in INR",
        "Colour-coded avatars for calendar views",
        "Roles: Hairstylist, Receptionist, Manager, etc.",
        "Active/inactive status management",
    ]
    add_bullet_list(slide, Inches(0.8), Inches(2.2), Inches(4.5), Inches(2.5),
                    features, font_size=13, color=LIGHT_GRAY)

    img = os.path.join(SCREENSHOTS, "staff", "staff-roster.jpg")
    add_screenshot(slide, img, Inches(5.8), Inches(1.4), Inches(7), Inches(5.5))

    # ========== SLIDE 9: POS & Billing ==========
    slide = prs.slides.add_slide(blank_layout)
    set_slide_bg(slide, DARK_BG)

    add_text_box(slide, Inches(0.8), Inches(0.4), Inches(8), Inches(0.8),
                 "POS & BILLING", font_size=36, color=GOLD, bold=True)
    add_gold_line(slide, Inches(0.8), Inches(1.2), Inches(4))

    add_text_box(slide, Inches(0.8), Inches(1.4), Inches(4.5), Inches(0.6),
                 "GST-compliant multi-firm invoicing",
                 font_size=16, color=LIGHT_GRAY)

    features = [
        "Bill from any of 5 firms with correct GSTIN",
        "Services: 5% GST (CGST 2.5% + SGST 2.5%)",
        "Products: 18% GST (CGST 9% + SGST 9%)",
        "SAC codes displayed on invoices",
        "Auto-numbered invoices with firm prefix",
        "Payment: Cash, Card, UPI, Bank Transfer, Split",
        "Payment status: Paid, Unpaid, Partial",
    ]
    add_bullet_list(slide, Inches(0.8), Inches(2.2), Inches(4.5), Inches(3),
                    features, font_size=13, color=LIGHT_GRAY)

    img = os.path.join(SCREENSHOTS, "pos", "pos-billing.jpg")
    add_screenshot(slide, img, Inches(5.8), Inches(1.4), Inches(7), Inches(5.5))

    # ========== SLIDE 10: Inventory ==========
    slide = prs.slides.add_slide(blank_layout)
    set_slide_bg(slide, DARK_BG)

    add_text_box(slide, Inches(0.8), Inches(0.4), Inches(8), Inches(0.8),
                 "INVENTORY MANAGEMENT", font_size=36, color=GOLD, bold=True)
    add_gold_line(slide, Inches(0.8), Inches(1.2), Inches(4))

    add_text_box(slide, Inches(0.8), Inches(1.4), Inches(4.5), Inches(0.6),
                 "Product catalog with real-time stock tracking",
                 font_size=16, color=LIGHT_GRAY)

    features = [
        "Product catalog: name, brand, SKU, category",
        "Cost price and selling price (paise precision)",
        "Real-time stock quantity tracking",
        "Low-stock threshold alerts",
        "Stock adjustment with reason logging",
        "Search by name or SKU",
    ]
    add_bullet_list(slide, Inches(0.8), Inches(2.2), Inches(4.5), Inches(2.5),
                    features, font_size=13, color=LIGHT_GRAY)

    img = os.path.join(SCREENSHOTS, "inventory", "inventory-overview.jpg")
    add_screenshot(slide, img, Inches(5.8), Inches(1.4), Inches(7), Inches(5.5))

    # ========== SLIDE 11: Reports ==========
    slide = prs.slides.add_slide(blank_layout)
    set_slide_bg(slide, DARK_BG)

    add_text_box(slide, Inches(0.8), Inches(0.4), Inches(8), Inches(0.8),
                 "REPORTS & ANALYTICS", font_size=36, color=GOLD, bold=True)
    add_gold_line(slide, Inches(0.8), Inches(1.2), Inches(4))

    add_text_box(slide, Inches(0.8), Inches(1.4), Inches(4.5), Inches(0.6),
                 "Data-driven insights for salon management",
                 font_size=16, color=LIGHT_GRAY)

    features = [
        "Revenue reports by date, branch, firm",
        "GST reports with CGST/SGST breakdowns",
        "Staff performance & commission tracking",
        "Appointment analytics & no-show rates",
        "Custom date range filtering",
        "Branch filtering (including All Branches)",
        "IST date grouping, INR formatting",
    ]
    add_bullet_list(slide, Inches(0.8), Inches(2.2), Inches(4.5), Inches(3),
                    features, font_size=13, color=LIGHT_GRAY)

    img = os.path.join(SCREENSHOTS, "reports", "reports-dashboard.jpg")
    add_screenshot(slide, img, Inches(5.8), Inches(1.4), Inches(7), Inches(5.5))

    # ========== SLIDE 12: Attendance & Settings ==========
    slide = prs.slides.add_slide(blank_layout)
    set_slide_bg(slide, DARK_BG)

    add_text_box(slide, Inches(0.8), Inches(0.4), Inches(8), Inches(0.8),
                 "ATTENDANCE & SETTINGS", font_size=36, color=GOLD, bold=True)
    add_gold_line(slide, Inches(0.8), Inches(1.2), Inches(4))

    # Attendance section
    add_text_box(slide, Inches(0.8), Inches(1.6), Inches(5.5), Inches(0.5),
                 "Attendance Tracking", font_size=22, color=WHITE, bold=True)

    att_features = [
        "Daily attendance grid for all staff",
        "Present, Absent, Half Day, Leave statuses",
        "Check-in/check-out time recording",
        "Leave requests with approval workflow",
        "Branch-specific attendance views",
    ]
    add_bullet_list(slide, Inches(0.8), Inches(2.2), Inches(5.5), Inches(2.5),
                    att_features, font_size=14, color=LIGHT_GRAY)

    # Settings section
    add_text_box(slide, Inches(0.8), Inches(4.5), Inches(5.5), Inches(0.5),
                 "Settings & Configuration", font_size=22, color=WHITE, bold=True)

    set_features = [
        "Branch management (name, location, address)",
        "Firm configuration with GSTIN and invoice prefix",
        "Multi-firm setup: 5 firms, 2 branches",
        "GST registration status per firm",
        "State and state code for GST compliance",
    ]
    add_bullet_list(slide, Inches(0.8), Inches(5.1), Inches(5.5), Inches(2),
                    set_features, font_size=14, color=LIGHT_GRAY)

    img = os.path.join(SCREENSHOTS, "attendance", "attendance-mark.jpg")
    add_screenshot(slide, img, Inches(7), Inches(1.4), Inches(5.8), Inches(2.5))

    img2 = os.path.join(SCREENSHOTS, "settings", "settings-overview.jpg")
    add_screenshot(slide, img2, Inches(7), Inches(4.2), Inches(5.8), Inches(2.5))

    # ========== SLIDE 13: Indian Compliance ==========
    slide = prs.slides.add_slide(blank_layout)
    set_slide_bg(slide, DARK_BG)

    add_text_box(slide, Inches(0.8), Inches(0.4), Inches(8), Inches(0.8),
                 "INDIAN COMPLIANCE — BUILT IN", font_size=36, color=GOLD, bold=True)
    add_gold_line(slide, Inches(0.8), Inches(1.2), Inches(4))

    # Multi-firm structure
    add_text_box(slide, Inches(0.8), Inches(1.6), Inches(5.5), Inches(0.5),
                 "Multi-Firm Structure", font_size=22, color=WHITE, bold=True)

    firms = [
        "Feruzan Salon BCR — GST Registered (GSTIN on file)",
        "Feruzan Hair Studio BCR — GST Registered",
        "Feruzan Academy BCR — GST Registered",
        "Feruzan Salon KN — Non-GST",
        "Feruzan Hair Studio KN — Non-GST",
    ]
    add_bullet_list(slide, Inches(0.8), Inches(2.2), Inches(5.5), Inches(2.5),
                    firms, font_size=14, color=LIGHT_GRAY)

    # Compliance features
    add_text_box(slide, Inches(7), Inches(1.6), Inches(5.5), Inches(0.5),
                 "Compliance Features", font_size=22, color=WHITE, bold=True)

    compliance = [
        "GST: 5% on services (CGST 2.5% + SGST 2.5%)",
        "GST: 18% on retail products",
        "SAC codes per service category",
        "Firm-specific GSTIN on invoices",
        "Firm-specific invoice number prefixes",
        "State & state code per firm",
        "INR with Indian number formatting (en-IN)",
        "All amounts in paise (integer precision)",
        "IST timezone across all operations",
        "+91 phone format with validation",
    ]
    add_bullet_list(slide, Inches(7), Inches(2.2), Inches(5.5), Inches(4),
                    compliance, font_size=14, color=LIGHT_GRAY)

    # ========== SLIDE 14: USPs ==========
    slide = prs.slides.add_slide(blank_layout)
    set_slide_bg(slide, DARK_BG)

    add_text_box(slide, Inches(0.8), Inches(0.4), Inches(10), Inches(0.8),
                 "UNIQUE SELLING PROPOSITIONS", font_size=36, color=GOLD, bold=True)
    add_gold_line(slide, Inches(0.8), Inches(1.2), Inches(4))

    usps = [
        ("Built for Indian Salons",
         "GST, SAC codes, INR, IST, +91 — native, not bolted on. No configuration needed."),
        ("Multi-Firm Billing",
         "5 firms across 2 branches, each with independent GSTIN and invoice numbering."),
        ("Colour Formula History",
         "Track hair colour, brand, shade, quantity per client. Critical for repeat visits."),
        ("Modern Architecture",
         "Next.js 16 with Partial Prerender — instant page loads. Not a legacy system."),
        ("Full Code Ownership",
         "No per-seat licensing. No vendor lock-in. Complete source code access."),
        ("Multi-Tenant Ready",
         "tenant_id on every table. Add another salon brand with zero code changes."),
    ]

    y = Inches(1.8)
    for i, (title, desc) in enumerate(usps):
        # Number circle
        add_text_box(slide, Inches(0.8), y, Inches(0.6), Inches(0.5),
                     str(i + 1), font_size=20, color=GOLD, bold=True)
        # Title
        add_text_box(slide, Inches(1.5), y, Inches(3.5), Inches(0.4),
                     title, font_size=18, color=WHITE, bold=True)
        # Description
        add_text_box(slide, Inches(1.5), y + Inches(0.35), Inches(10), Inches(0.4),
                     desc, font_size=14, color=MUTED)
        y += Inches(0.85)

    # ========== SLIDE 15: Competitive Analysis ==========
    slide = prs.slides.add_slide(blank_layout)
    set_slide_bg(slide, DARK_BG)

    add_text_box(slide, Inches(0.8), Inches(0.4), Inches(10), Inches(0.8),
                 "COMPETITIVE POSITIONING", font_size=36, color=GOLD, bold=True)
    add_gold_line(slide, Inches(0.8), Inches(1.2), Inches(4))

    # Table header
    headers = ["Feature", "This CRM", "Zenoti", "Generic CRM"]
    x_positions = [Inches(0.8), Inches(4.5), Inches(7.5), Inches(10.2)]
    widths = [Inches(3.5), Inches(2.8), Inches(2.5), Inches(2.5)]

    for x, w, h_text in zip(x_positions, widths, headers):
        add_text_box(slide, x, Inches(1.6), w, Inches(0.4),
                     h_text, font_size=16, color=GOLD, bold=True)

    rows = [
        ("Indian GST compliance (multi-firm)", "Native", "Limited", "No"),
        ("Multi-firm billing (5 firms)", "Yes", "Single entity", "No"),
        ("Hair colour/product tracking", "Yes", "Limited", "No"),
        ("Per-seat monthly cost", "None", "$50-200/seat", "$25-100/seat"),
        ("Source code ownership", "Full", "No", "No"),
        ("Modern tech stack (Next.js 16)", "Yes", "Legacy", "Varies"),
        ("Multi-tenant architecture", "Yes", "Yes", "Limited"),
        ("Custom to business needs", "Complete", "Config only", "Config only"),
    ]

    y = Inches(2.2)
    for feature, ours, zenoti, generic in zip(
        [r[0] for r in rows], [r[1] for r in rows],
        [r[2] for r in rows], [r[3] for r in rows]
    ):
        add_text_box(slide, x_positions[0], y, widths[0], Inches(0.35),
                     feature, font_size=13, color=LIGHT_GRAY)

        color_ours = ACCENT_GREEN if ours in ("Native", "Yes", "Full", "None", "Complete") else WHITE
        add_text_box(slide, x_positions[1], y, widths[1], Inches(0.35),
                     ours, font_size=13, color=color_ours, bold=True)

        add_text_box(slide, x_positions[2], y, widths[2], Inches(0.35),
                     zenoti, font_size=13, color=MUTED)

        add_text_box(slide, x_positions[3], y, widths[3], Inches(0.35),
                     generic, font_size=13, color=MUTED)
        y += Inches(0.55)

    # ========== SLIDE 16: Enhancement Roadmap ==========
    slide = prs.slides.add_slide(blank_layout)
    set_slide_bg(slide, DARK_BG)

    add_text_box(slide, Inches(0.8), Inches(0.4), Inches(10), Inches(0.8),
                 "ENHANCEMENT ROADMAP", font_size=36, color=GOLD, bold=True)
    add_gold_line(slide, Inches(0.8), Inches(1.2), Inches(4))

    phases = [
        ("Phase 1", "Security & Access", "2-3 weeks", "Authentication, RBAC, RLS, audit trail"),
        ("Phase 2", "Dashboard Enhancements", "1-2 weeks", "Revenue widgets, utilisation metrics"),
        ("Phase 3", "Client Communication", "3-4 weeks", "WhatsApp/SMS reminders, birthday alerts"),
        ("Phase 4", "Online Booking", "4-6 weeks", "Client portal, availability engine, self-booking"),
        ("Phase 5", "Financial Tools", "2-3 weeks", "Data export, print invoices, payment gateway"),
        ("Phase 6", "Loyalty & Packages", "3-4 weeks", "Points programme, service bundles, gift cards"),
    ]

    y = Inches(1.8)
    for phase, title, timeline, desc in phases:
        add_text_box(slide, Inches(0.8), y, Inches(1.5), Inches(0.4),
                     phase, font_size=16, color=GOLD, bold=True)
        add_text_box(slide, Inches(2.5), y, Inches(3.5), Inches(0.4),
                     title, font_size=16, color=WHITE, bold=True)
        add_text_box(slide, Inches(6.2), y, Inches(1.8), Inches(0.4),
                     timeline, font_size=14, color=ACCENT_BLUE)
        add_text_box(slide, Inches(8.2), y, Inches(4.5), Inches(0.4),
                     desc, font_size=13, color=MUTED)
        y += Inches(0.65)

    add_text_box(slide, Inches(0.8), Inches(6), Inches(11.5), Inches(0.8),
                 "Recommended first 90 days: Phase 1 (auth) + Phase 2 (dashboard) + Phase 3 (WhatsApp) "
                 "delivers a production-ready, client-communicating system.",
                 font_size=15, color=LIGHT_GRAY)

    # ========== SLIDE 17: Pricing ==========
    slide = prs.slides.add_slide(blank_layout)
    set_slide_bg(slide, DARK_BG)

    add_text_box(slide, Inches(0.8), Inches(0.4), Inches(10), Inches(0.8),
                 "ENGAGEMENT MODEL", font_size=36, color=GOLD, bold=True)
    add_gold_line(slide, Inches(0.8), Inches(1.2), Inches(4))

    add_text_box(slide, Inches(0.8), Inches(1.6), Inches(11.5), Inches(0.6),
                 "One-time development + optional annual maintenance. No per-seat fees. No vendor lock-in.",
                 font_size=18, color=LIGHT_GRAY)

    # Pricing boxes
    prices = [
        ("Current Build", "Delivered", "10 integrated modules\nMulti-branch, multi-firm\nGST compliance\nFull source code"),
        ("Maintenance", "Annual", "Bug fixes & security patches\nMinor enhancements\nSupabase monitoring\nPriority support"),
        ("Enhancements", "Per Phase", "Authentication & RBAC\nWhatsApp integration\nOnline booking portal\nScoped and estimated"),
    ]

    x = Inches(0.8)
    for title, period, features in prices:
        shape = slide.shapes.add_shape(
            MSO_SHAPE.ROUNDED_RECTANGLE, x, Inches(2.6), Inches(3.8), Inches(4)
        )
        shape.fill.solid()
        shape.fill.fore_color.rgb = RGBColor(0x25, 0x25, 0x3A)
        shape.line.color.rgb = RGBColor(0x3A, 0x3A, 0x50)
        shape.line.width = Pt(1)

        tf = shape.text_frame
        tf.word_wrap = True

        p = tf.paragraphs[0]
        p.text = title
        p.font.size = Pt(22)
        p.font.color.rgb = GOLD
        p.font.bold = True
        p.font.name = "Calibri"
        p.alignment = PP_ALIGN.CENTER
        p.space_after = Pt(4)

        p2 = tf.add_paragraph()
        p2.text = period
        p2.font.size = Pt(14)
        p2.font.color.rgb = MUTED
        p2.font.name = "Calibri"
        p2.alignment = PP_ALIGN.CENTER
        p2.space_after = Pt(16)

        for line in features.split("\n"):
            p3 = tf.add_paragraph()
            p3.text = line
            p3.font.size = Pt(14)
            p3.font.color.rgb = LIGHT_GRAY
            p3.font.name = "Calibri"
            p3.alignment = PP_ALIGN.CENTER
            p3.space_after = Pt(6)

        x += Inches(4.2)

    # ========== SLIDE 18: Thank You ==========
    slide = prs.slides.add_slide(blank_layout)
    set_slide_bg(slide, DARKER_BG)

    add_gold_line(slide, Inches(1.5), Inches(2.8), Inches(10))

    add_text_box(slide, Inches(1.5), Inches(1.5), Inches(10), Inches(1.2),
                 "THANK YOU", font_size=48, color=GOLD, bold=True,
                 alignment=PP_ALIGN.CENTER)

    add_text_box(slide, Inches(1.5), Inches(3.2), Inches(10), Inches(0.8),
                 "Luxury Salon CRM", font_size=28, color=WHITE,
                 alignment=PP_ALIGN.CENTER)

    add_text_box(slide, Inches(1.5), Inches(4.2), Inches(10), Inches(0.8),
                 "Built for Indian luxury salons. Ready for production.",
                 font_size=18, color=MUTED, alignment=PP_ALIGN.CENTER)

    add_gold_line(slide, Inches(1.5), Inches(5.2), Inches(10))

    add_text_box(slide, Inches(1.5), Inches(5.8), Inches(10), Inches(0.6),
                 "Questions & Discussion",
                 font_size=20, color=WHITE, alignment=PP_ALIGN.CENTER)

    # Save
    prs.save(OUTPUT)
    print(f"Presentation saved to: {OUTPUT}")
    print(f"Total slides: {len(prs.slides)}")


if __name__ == "__main__":
    build_presentation()
