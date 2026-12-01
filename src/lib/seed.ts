import { getSupabase, tenantId } from "./supabase";

export async function seedDatabase() {
  const sb = getSupabase();
  const tid = tenantId();

  const { data: existing } = await sb
    .from("salon_staff")
    .select("id")
    .eq("tenant_id", tid)
    .limit(1);

  if (existing && existing.length > 0) return;

  // Tenant
  await sb.from("salon_tenants").upsert({
    id: tid,
    name: "Feruzan Salon",
  });

  // Branches
  await sb.from("salon_branches").insert([
    { id: "branch_bcr", tenant_id: tid, name: "Boat Club Road", location: "Pune", address: "Boat Club Road, Pune" },
    { id: "branch_kn", tenant_id: tid, name: "Kalyani Nagar", location: "Pune", address: "Kalyani Nagar, Pune" },
  ]);

  // Firms
  await sb.from("salon_firms").insert([
    { id: "firm_ae", tenant_id: tid, name: "Arihma Enterprises", branch_id: "branch_bcr", type: "trading", is_gst_registered: 1, invoice_prefix: "AE", gstin: "27AABCA1234B1Z5", address: "Boat Club Road, Pune - 411001", state: "Maharashtra", state_code: "27" },
    { id: "firm_abp", tenant_id: tid, name: "Arihma Beauty Parlour", branch_id: "branch_bcr", type: "service", is_gst_registered: 1, invoice_prefix: "ABP", gstin: "27AABCA5678C1Z3", address: "Boat Club Road, Pune - 411001", state: "Maharashtra", state_code: "27" },
    { id: "firm_tga", tenant_id: tid, name: "The Gazelle Academy", branch_id: "branch_bcr", type: "service", is_gst_registered: 0, invoice_prefix: "TGA", gstin: null, address: "Boat Club Road, Pune - 411001", state: "Maharashtra", state_code: "27" },
    { id: "firm_np", tenant_id: tid, name: "Nictarli Parlour", branch_id: "branch_kn", type: "service", is_gst_registered: 1, invoice_prefix: "NP", gstin: "27AADCN9012D1Z7", address: "Kalyani Nagar, Pune - 411006", state: "Maharashtra", state_code: "27" },
    { id: "firm_tg", tenant_id: tid, name: "The Gazelle", branch_id: "branch_kn", type: "service", is_gst_registered: 0, invoice_prefix: "TG", gstin: null, address: "Kalyani Nagar, Pune - 411006", state: "Maharashtra", state_code: "27" },
  ]);

  // Staff
  const staffColors = ["#D4A574", "#7CB9E8", "#F4A7BB", "#90C695", "#C5A3FF", "#FF9F76", "#6BB5D9", "#E8829B"];
  const staffData = [
    { title: "Miss", first: "Navaz", last: "Mohta", role: "Receptionist", firm: "firm_tga", branch: "branch_bcr", salary: 3800000 },
    { title: "Miss", first: "Sunita", last: "Surti", role: "Hairstylist", firm: "firm_abp", branch: "branch_bcr", salary: 2500000 },
    { title: "Miss", first: "Tanuja", last: "Pillay", role: "Hairstylist", firm: "firm_abp", branch: "branch_bcr", salary: 2500000 },
    { title: "Mrs.", first: "Anahita", last: "Khorana", role: "Hairstylist", firm: "firm_abp", branch: "branch_bcr", salary: 2500000 },
    { title: "Miss", first: "Pratima", last: "Kamble", role: "Hairstylist", firm: "firm_abp", branch: "branch_bcr", salary: 2000000 },
    { title: "Mr.", first: "Vrushali", last: "Sonawane", role: "Hairstylist", firm: "firm_abp", branch: "branch_bcr", salary: 2500000 },
    { title: "Mr.", first: "Vijay", last: "Gaikwad", role: "Office Assistant", firm: "firm_abp", branch: "branch_bcr", salary: 1800000 },
    { title: "Miss", first: "Tarsha", last: "Khorana", role: "Senior Hairstylist", firm: "firm_abp", branch: "branch_bcr", salary: 5000000 },
    { title: "Mr.", first: "Suresh", last: "Phate", role: "Accountant", firm: "firm_tga", branch: "branch_bcr", salary: 2500000 },
    { title: "Miss", first: "Pricilla", last: "Alex", role: "Receptionist", firm: "firm_np", branch: "branch_kn", salary: 2800000 },
    { title: "Miss", first: "Shirin", last: "Shaikh", role: "Hairstylist", firm: "firm_np", branch: "branch_kn", salary: 2500000 },
    { title: "Miss", first: "Pournima", last: "Ghodke", role: "Hairstylist", firm: "firm_np", branch: "branch_kn", salary: 2500000 },
    { title: "Mrs.", first: "Jasmine", last: "Makasare", role: "Hairstylist", firm: "firm_np", branch: "branch_kn", salary: 2500000 },
    { title: "Mr.", first: "Vishwakant", last: "Adhav", role: "Senior Hairstylist", firm: "firm_np", branch: "branch_kn", salary: 3500000 },
    { title: "Miss", first: "Madhavi", last: "Ghule", role: "Senior Hairstylist", firm: "firm_np", branch: "branch_kn", salary: 5000000 },
    { title: "Mr.", first: "Amol", last: "Vidhate", role: "Hairstylist", firm: "firm_tg", branch: "branch_kn", salary: 2000000 },
    { title: "Mr.", first: "Wannaya", last: "Hasnapur", role: "Driver", firm: "firm_tg", branch: "branch_kn", salary: 1800000 },
  ];

  const staffRows = staffData.map((s, i) => ({
    id: `staff_${s.first.toLowerCase()}`,
    tenant_id: tid,
    title: s.title,
    first_name: s.first,
    last_name: s.last,
    role: s.role,
    designation: s.role,
    firm_id: s.firm,
    branch_id: s.branch,
    color: staffColors[i % staffColors.length],
    commission_pct: s.role.includes("stylist") || s.role.includes("Stylist") ? 25 : 0,
    basic_salary: s.salary,
    is_active: 1,
  }));
  await sb.from("salon_staff").insert(staffRows);

  // Service categories (SAC: 999721 hairdressing, 999722 cosmetic/nails, 999729 other beauty)
  await sb.from("salon_service_categories").insert([
    { id: "cat_hair", tenant_id: tid, name: "Hair", sac_code: "999721" },
    { id: "cat_skin", tenant_id: tid, name: "Skin & Beauty", sac_code: "999722" },
    { id: "cat_grooming", tenant_id: tid, name: "Grooming", sac_code: "999721" },
    { id: "cat_nails", tenant_id: tid, name: "Nails", sac_code: "999722" },
    { id: "cat_spa", tenant_id: tid, name: "Spa & Wellness", sac_code: "999729" },
    { id: "cat_bridal", tenant_id: tid, name: "Bridal", sac_code: "999729" },
  ]);

  // Services
  const services = [
    { id: "svc_haircut_m", name: "Hair Cut (Men)", duration: 30, price: 50000, cat: "cat_hair" },
    { id: "svc_haircut_w", name: "Hair Cut (Women)", duration: 45, price: 80000, cat: "cat_hair" },
    { id: "svc_haircutstyle", name: "Hair Cut & Style", duration: 60, price: 120000, cat: "cat_hair" },
    { id: "svc_haircolor", name: "Hair Color", duration: 90, price: 250000, cat: "cat_hair" },
    { id: "svc_highlights", name: "Highlights", duration: 120, price: 350000, cat: "cat_hair" },
    { id: "svc_blowdry", name: "Blow Dry", duration: 30, price: 60000, cat: "cat_hair" },
    { id: "svc_hairspa", name: "Hair Spa", duration: 60, price: 150000, cat: "cat_hair" },
    { id: "svc_hairspabd", name: "Hair Spa & Blow Dry", duration: 60, price: 180000, cat: "cat_hair" },
    { id: "svc_keratin", name: "Keratin Treatment", duration: 120, price: 500000, cat: "cat_hair" },
    { id: "svc_smoothening", name: "Smoothening", duration: 150, price: 600000, cat: "cat_hair" },
    { id: "svc_facial_basic", name: "Basic Facial", duration: 45, price: 100000, cat: "cat_skin" },
    { id: "svc_facial_hydrating", name: "Facial - Hydrating", duration: 60, price: 200000, cat: "cat_skin" },
    { id: "svc_facial_antiage", name: "Anti-Ageing Facial", duration: 75, price: 300000, cat: "cat_skin" },
    { id: "svc_cleanup", name: "Cleanup", duration: 45, price: 120000, cat: "cat_skin" },
    { id: "svc_bleach", name: "Bleach", duration: 30, price: 60000, cat: "cat_skin" },
    { id: "svc_waxing_full", name: "Full Body Waxing", duration: 90, price: 250000, cat: "cat_skin" },
    { id: "svc_threading", name: "Threading", duration: 15, price: 20000, cat: "cat_skin" },
    { id: "svc_beardtrim", name: "Beard Trim", duration: 20, price: 30000, cat: "cat_grooming" },
    { id: "svc_beardgroom", name: "Beard Grooming", duration: 30, price: 50000, cat: "cat_grooming" },
    { id: "svc_haircutbeard", name: "Hair Cut & Beard", duration: 60, price: 80000, cat: "cat_grooming" },
    { id: "svc_headmassage", name: "Head Massage", duration: 30, price: 40000, cat: "cat_grooming" },
    { id: "svc_groompackage", name: "Grooming Package", duration: 90, price: 200000, cat: "cat_grooming" },
    { id: "svc_manicure", name: "Manicure", duration: 45, price: 80000, cat: "cat_nails" },
    { id: "svc_pedicure", name: "Pedicure", duration: 60, price: 100000, cat: "cat_nails" },
    { id: "svc_manicped", name: "Manicure & Pedicure", duration: 90, price: 160000, cat: "cat_nails" },
    { id: "svc_gelnails", name: "Gel Nails", duration: 60, price: 150000, cat: "cat_nails" },
    { id: "svc_nailart", name: "Nail Art", duration: 60, price: 120000, cat: "cat_nails" },
    { id: "svc_bridal_consult", name: "Bridal Consultation", duration: 60, price: 250000, cat: "cat_bridal" },
    { id: "svc_bridal_makeup", name: "Bridal Makeup", duration: 180, price: 1500000, cat: "cat_bridal" },
    { id: "svc_bridal_package", name: "Bridal Package", duration: 300, price: 2500000, cat: "cat_bridal" },
  ];

  const svcRows = services.map((s) => ({
    id: s.id,
    tenant_id: tid,
    name: s.name,
    duration: s.duration,
    price: s.price,
    category_id: s.cat,
    is_active: 1,
    gst_rate_bps: 500,
  }));
  await sb.from("salon_services").insert(svcRows);

  // Clients
  const clients = [
    { id: "cl_priya_m", name: "Priya Malhotra", phone: "9876543210", gender: "F" },
    { id: "cl_sneha_p", name: "Sneha Patil", phone: "9876543211", gender: "F" },
    { id: "cl_riya_s", name: "Riya Sharma", phone: "9876543212", gender: "F" },
    { id: "cl_divya_n", name: "Divya Nair", phone: "9876543213", gender: "F" },
    { id: "cl_kavya_d", name: "Kavya Deshmukh", phone: "9876543214", gender: "F" },
    { id: "cl_meera_k", name: "Meera Kulkarni", phone: "9876543215", gender: "F" },
    { id: "cl_ananya_g", name: "Ananya Gupta", phone: "9876543216", gender: "F" },
    { id: "cl_pooja_j", name: "Pooja Joshi", phone: "9876543217", gender: "F" },
    { id: "cl_nidhi_b", name: "Nidhi Bansal", phone: "9876543218", gender: "F" },
    { id: "cl_arjun_v", name: "Arjun Verma", phone: "9876543219", gender: "M" },
    { id: "cl_karan_j", name: "Karan Joshi", phone: "9876543220", gender: "M" },
    { id: "cl_rahul_k", name: "Rahul Kapoor", phone: "9876543221", gender: "M" },
    { id: "cl_siddharth_j", name: "Siddharth Jain", phone: "9876543222", gender: "M" },
    { id: "cl_aditya_s", name: "Aditya Sharma", phone: "9876543223", gender: "M" },
    { id: "cl_rohan_m", name: "Rohan Malhotra", phone: "9876543224", gender: "M" },
    { id: "cl_sara_k", name: "Sara Khan", phone: "9876543225", gender: "F" },
    { id: "cl_tanya_d", name: "Tanya D'Souza", phone: "9876543226", gender: "F" },
    { id: "cl_alisha_m", name: "Alisha Merchant", phone: "9876543227", gender: "F" },
    { id: "cl_ishita_r", name: "Ishita Rao", phone: "9876543228", gender: "F" },
    { id: "cl_rhea_k", name: "Rhea Kapoor", phone: "9876543229", gender: "F" },
  ];

  const clientRows = clients.map((c) => ({
    id: c.id,
    tenant_id: tid,
    name: c.name,
    phone: c.phone,
    gender: c.gender,
  }));
  await sb.from("salon_clients").insert(clientRows);

  // Appointments for today
  const today = new Date().toISOString().split("T")[0];
  const svcMap = new Map(services.map((s) => [s.id, s]));

  const appointments = [
    { client: "cl_priya_m", staff: "staff_sunita", service: "svc_hairspabd", start: "10:00", status: "completed", branch: "branch_bcr", firm: "firm_abp" },
    { client: "cl_ananya_g", staff: "staff_sunita", service: "svc_haircolor", start: "12:00", status: "in_progress", branch: "branch_bcr", firm: "firm_abp" },
    { client: "cl_pooja_j", staff: "staff_sunita", service: "svc_haircutstyle", start: "14:30", status: "upcoming", branch: "branch_bcr", firm: "firm_abp" },
    { client: "cl_meera_k", staff: "staff_sunita", service: "svc_keratin", start: "16:00", status: "upcoming", branch: "branch_bcr", firm: "firm_abp" },
    { client: "cl_sneha_p", staff: "staff_tanuja", service: "svc_haircut_w", start: "10:30", status: "completed", branch: "branch_bcr", firm: "firm_abp" },
    { client: "cl_kavya_d", staff: "staff_tanuja", service: "svc_blowdry", start: "11:30", status: "completed", branch: "branch_bcr", firm: "firm_abp" },
    { client: "cl_sara_k", staff: "staff_tanuja", service: "svc_highlights", start: "13:00", status: "in_progress", branch: "branch_bcr", firm: "firm_abp" },
    { client: "cl_divya_n", staff: "staff_anahita", service: "svc_facial_hydrating", start: "10:30", status: "completed", branch: "branch_bcr", firm: "firm_abp" },
    { client: "cl_ishita_r", staff: "staff_anahita", service: "svc_facial_antiage", start: "12:30", status: "in_progress", branch: "branch_bcr", firm: "firm_abp" },
    { client: "cl_nidhi_b", staff: "staff_anahita", service: "svc_bridal_consult", start: "16:00", status: "upcoming", branch: "branch_bcr", firm: "firm_abp" },
    { client: "cl_riya_s", staff: "staff_tarsha", service: "svc_hairspa", start: "10:00", status: "completed", branch: "branch_bcr", firm: "firm_abp" },
    { client: "cl_tanya_d", staff: "staff_tarsha", service: "svc_smoothening", start: "13:00", status: "upcoming", branch: "branch_bcr", firm: "firm_abp" },
    { client: "cl_rhea_k", staff: "staff_tarsha", service: "svc_keratin", start: "16:00", status: "upcoming", branch: "branch_bcr", firm: "firm_abp" },
    { client: "cl_arjun_v", staff: "staff_pratima", service: "svc_haircut_m", start: "10:00", status: "completed", branch: "branch_bcr", firm: "firm_abp" },
    { client: "cl_karan_j", staff: "staff_pratima", service: "svc_haircutbeard", start: "11:00", status: "completed", branch: "branch_bcr", firm: "firm_abp" },
    { client: "cl_rahul_k", staff: "staff_pratima", service: "svc_beardgroom", start: "14:00", status: "upcoming", branch: "branch_bcr", firm: "firm_abp" },
    { client: "cl_siddharth_j", staff: "staff_pratima", service: "svc_groompackage", start: "15:30", status: "upcoming", branch: "branch_bcr", firm: "firm_abp" },
    { client: "cl_aditya_s", staff: "staff_vrushali", service: "svc_haircut_m", start: "10:30", status: "completed", branch: "branch_bcr", firm: "firm_abp" },
    { client: "cl_rohan_m", staff: "staff_vrushali", service: "svc_haircolor", start: "12:00", status: "in_progress", branch: "branch_bcr", firm: "firm_abp" },
    { client: "cl_alisha_m", staff: "staff_vrushali", service: "svc_haircutstyle", start: "15:00", status: "upcoming", branch: "branch_bcr", firm: "firm_abp" },
  ];

  for (const appt of appointments) {
    const svc = svcMap.get(appt.service)!;
    const [startH, startM] = appt.start.split(":").map(Number);
    const endMinutes = startH * 60 + startM + svc.duration;
    const endH = Math.floor(endMinutes / 60);
    const endM = endMinutes % 60;
    const endTime = `${String(endH).padStart(2, "0")}:${String(endM).padStart(2, "0")}`;
    const apptId = `appt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

    await sb.from("salon_appointments").insert({
      id: apptId,
      tenant_id: tid,
      client_id: appt.client,
      staff_id: appt.staff,
      branch_id: appt.branch,
      firm_id: appt.firm,
      date: today,
      start_time: appt.start,
      end_time: endTime,
      duration: svc.duration,
      status: appt.status,
    });

    await sb.from("salon_appointment_services").insert({
      id: `as_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
      tenant_id: tid,
      appointment_id: apptId,
      service_id: appt.service,
      price: svc.price,
    });
  }
}
