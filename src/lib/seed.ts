import Database from "better-sqlite3";

function uid() {
  return Math.random().toString(36).slice(2, 11) + Date.now().toString(36);
}

export function seedDatabase(db: Database.Database) {
  const hasStaff = db.prepare("SELECT COUNT(*) as cnt FROM staff").get() as { cnt: number };
  if (hasStaff.cnt > 0) return;

  // Branches
  db.prepare("INSERT INTO branches (id, name, location, address) VALUES (?, ?, ?, ?)").run(
    "branch_bcr", "Boat Club Road", "Pune", "Boat Club Road, Pune"
  );
  db.prepare("INSERT INTO branches (id, name, location, address) VALUES (?, ?, ?, ?)").run(
    "branch_kn", "Kalyani Nagar", "Pune", "Kalyani Nagar, Pune"
  );

  // Firms
  const firms = [
    { id: "firm_ae", name: "Arihma Enterprises", branch: "branch_bcr", type: "trading", gst: 1, prefix: "AE" },
    { id: "firm_abp", name: "Arihma Beauty Parlour", branch: "branch_bcr", type: "service", gst: 1, prefix: "ABP" },
    { id: "firm_tga", name: "The Gazelle Academy", branch: "branch_bcr", type: "service", gst: 0, prefix: "TGA" },
    { id: "firm_np", name: "Nictarli Parlour", branch: "branch_kn", type: "service", gst: 1, prefix: "NP" },
    { id: "firm_tg", name: "The Gazelle", branch: "branch_kn", type: "service", gst: 0, prefix: "TG" },
  ];

  const insertFirm = db.prepare(
    "INSERT INTO firms (id, name, branch_id, type, is_gst_registered, invoice_prefix) VALUES (?, ?, ?, ?, ?, ?)"
  );
  for (const f of firms) {
    insertFirm.run(f.id, f.name, f.branch, f.type, f.gst, f.prefix);
  }

  // Staff — real employee data
  const staffColors = ["#D4A574", "#7CB9E8", "#F4A7BB", "#90C695", "#C5A3FF", "#FF9F76", "#6BB5D9", "#E8829B"];
  const staffData = [
    // Boat Club Road
    { title: "Miss", first: "Navaz", last: "Mohta", role: "Receptionist", firm: "firm_tga", branch: "branch_bcr", salary: 3800000 },
    { title: "Miss", first: "Sunita", last: "Surti", role: "Hairstylist", firm: "firm_abp", branch: "branch_bcr", salary: 2500000 },
    { title: "Miss", first: "Tanuja", last: "Pillay", role: "Hairstylist", firm: "firm_abp", branch: "branch_bcr", salary: 2500000 },
    { title: "Mrs.", first: "Anahita", last: "Khorana", role: "Hairstylist", firm: "firm_abp", branch: "branch_bcr", salary: 2500000 },
    { title: "Miss", first: "Pratima", last: "Kamble", role: "Hairstylist", firm: "firm_abp", branch: "branch_bcr", salary: 2000000 },
    { title: "Mr.", first: "Vrushali", last: "Sonawane", role: "Hairstylist", firm: "firm_abp", branch: "branch_bcr", salary: 2500000 },
    { title: "Mr.", first: "Vijay", last: "Gaikwad", role: "Office Assistant", firm: "firm_abp", branch: "branch_bcr", salary: 1800000 },
    { title: "Miss", first: "Tarsha", last: "Khorana", role: "Senior Hairstylist", firm: "firm_abp", branch: "branch_bcr", salary: 5000000 },
    { title: "Mr.", first: "Suresh", last: "Phate", role: "Accountant", firm: "firm_tga", branch: "branch_bcr", salary: 2500000 },
    // Kalyani Nagar
    { title: "Miss", first: "Pricilla", last: "Alex", role: "Receptionist", firm: "firm_np", branch: "branch_kn", salary: 2800000 },
    { title: "Miss", first: "Shirin", last: "Shaikh", role: "Hairstylist", firm: "firm_np", branch: "branch_kn", salary: 2500000 },
    { title: "Miss", first: "Pournima", last: "Ghodke", role: "Hairstylist", firm: "firm_np", branch: "branch_kn", salary: 2500000 },
    { title: "Mrs.", first: "Jasmine", last: "Makasare", role: "Hairstylist", firm: "firm_np", branch: "branch_kn", salary: 2500000 },
    { title: "Mr.", first: "Vishwakant", last: "Adhav", role: "Senior Hairstylist", firm: "firm_np", branch: "branch_kn", salary: 3500000 },
    { title: "Miss", first: "Madhavi", last: "Ghule", role: "Senior Hairstylist", firm: "firm_np", branch: "branch_kn", salary: 5000000 },
    { title: "Mr.", first: "Amol", last: "Vidhate", role: "Hairstylist", firm: "firm_tg", branch: "branch_kn", salary: 2000000 },
    { title: "Mr.", first: "Wannaya", last: "Hasnapur", role: "Driver", firm: "firm_tg", branch: "branch_kn", salary: 1800000 },
  ];

  const insertStaff = db.prepare(
    `INSERT INTO staff (id, title, first_name, last_name, role, designation, firm_id, branch_id, color, commission_pct, basic_salary, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
  );
  staffData.forEach((s, i) => {
    insertStaff.run(
      `staff_${s.first.toLowerCase()}`,
      s.title, s.first, s.last, s.role, s.role,
      s.firm, s.branch,
      staffColors[i % staffColors.length],
      s.role.includes("stylist") || s.role.includes("Stylist") ? 25 : 0,
      s.salary
    );
  });

  // Service categories
  const categories = [
    { id: "cat_hair", name: "Hair" },
    { id: "cat_skin", name: "Skin & Beauty" },
    { id: "cat_grooming", name: "Grooming" },
    { id: "cat_nails", name: "Nails" },
    { id: "cat_spa", name: "Spa & Wellness" },
    { id: "cat_bridal", name: "Bridal" },
  ];

  const insertCat = db.prepare("INSERT INTO service_categories (id, name) VALUES (?, ?)");
  for (const c of categories) {
    insertCat.run(c.id, c.name);
  }

  // Services (prices in paise)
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

  const insertSvc = db.prepare(
    "INSERT INTO services (id, name, duration, price, category_id, is_active) VALUES (?, ?, ?, ?, ?, 1)"
  );
  for (const s of services) {
    insertSvc.run(s.id, s.name, s.duration, s.price, s.cat);
  }

  // Sample clients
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

  const insertClient = db.prepare("INSERT INTO clients (id, name, phone, gender) VALUES (?, ?, ?, ?)");
  for (const c of clients) {
    insertClient.run(c.id, c.name, c.phone, c.gender);
  }

  // Appointments for today — Boat Club Road branch (service staff only)
  const today = new Date().toISOString().split("T")[0];

  const appointments = [
    // Sunita Surti
    { client: "cl_priya_m", staff: "staff_sunita", service: "svc_hairspabd", start: "10:00", status: "completed", branch: "branch_bcr", firm: "firm_abp" },
    { client: "cl_ananya_g", staff: "staff_sunita", service: "svc_haircolor", start: "12:00", status: "in_progress", branch: "branch_bcr", firm: "firm_abp" },
    { client: "cl_pooja_j", staff: "staff_sunita", service: "svc_haircutstyle", start: "14:30", status: "upcoming", branch: "branch_bcr", firm: "firm_abp" },
    { client: "cl_meera_k", staff: "staff_sunita", service: "svc_keratin", start: "16:00", status: "upcoming", branch: "branch_bcr", firm: "firm_abp" },

    // Tanuja Pillay
    { client: "cl_sneha_p", staff: "staff_tanuja", service: "svc_haircut_w", start: "10:30", status: "completed", branch: "branch_bcr", firm: "firm_abp" },
    { client: "cl_kavya_d", staff: "staff_tanuja", service: "svc_blowdry", start: "11:30", status: "completed", branch: "branch_bcr", firm: "firm_abp" },
    { client: "cl_sara_k", staff: "staff_tanuja", service: "svc_highlights", start: "13:00", status: "in_progress", branch: "branch_bcr", firm: "firm_abp" },

    // Anahita Khorana
    { client: "cl_divya_n", staff: "staff_anahita", service: "svc_facial_hydrating", start: "10:30", status: "completed", branch: "branch_bcr", firm: "firm_abp" },
    { client: "cl_ishita_r", staff: "staff_anahita", service: "svc_facial_antiage", start: "12:30", status: "in_progress", branch: "branch_bcr", firm: "firm_abp" },
    { client: "cl_nidhi_b", staff: "staff_anahita", service: "svc_bridal_consult", start: "16:00", status: "upcoming", branch: "branch_bcr", firm: "firm_abp" },

    // Tarsha Khorana
    { client: "cl_riya_s", staff: "staff_tarsha", service: "svc_hairspa", start: "10:00", status: "completed", branch: "branch_bcr", firm: "firm_abp" },
    { client: "cl_tanya_d", staff: "staff_tarsha", service: "svc_smoothening", start: "13:00", status: "upcoming", branch: "branch_bcr", firm: "firm_abp" },
    { client: "cl_rhea_k", staff: "staff_tarsha", service: "svc_keratin", start: "16:00", status: "upcoming", branch: "branch_bcr", firm: "firm_abp" },

    // Pratima Kamble
    { client: "cl_arjun_v", staff: "staff_pratima", service: "svc_haircut_m", start: "10:00", status: "completed", branch: "branch_bcr", firm: "firm_abp" },
    { client: "cl_karan_j", staff: "staff_pratima", service: "svc_haircutbeard", start: "11:00", status: "completed", branch: "branch_bcr", firm: "firm_abp" },
    { client: "cl_rahul_k", staff: "staff_pratima", service: "svc_beardgroom", start: "14:00", status: "upcoming", branch: "branch_bcr", firm: "firm_abp" },
    { client: "cl_siddharth_j", staff: "staff_pratima", service: "svc_groompackage", start: "15:30", status: "upcoming", branch: "branch_bcr", firm: "firm_abp" },

    // Vrushali Sonawane
    { client: "cl_aditya_s", staff: "staff_vrushali", service: "svc_haircut_m", start: "10:30", status: "completed", branch: "branch_bcr", firm: "firm_abp" },
    { client: "cl_rohan_m", staff: "staff_vrushali", service: "svc_haircolor", start: "12:00", status: "in_progress", branch: "branch_bcr", firm: "firm_abp" },
    { client: "cl_alisha_m", staff: "staff_vrushali", service: "svc_haircutstyle", start: "15:00", status: "upcoming", branch: "branch_bcr", firm: "firm_abp" },
  ];

  const svcMap = new Map(services.map((s) => [s.id, s]));

  const insertAppt = db.prepare(
    `INSERT INTO appointments (id, client_id, staff_id, branch_id, firm_id, date, start_time, end_time, duration, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertApptSvc = db.prepare(
    "INSERT INTO appointment_services (id, appointment_id, service_id, price) VALUES (?, ?, ?, ?)"
  );

  for (const appt of appointments) {
    const svc = svcMap.get(appt.service)!;
    const [startH, startM] = appt.start.split(":").map(Number);
    const endMinutes = startH * 60 + startM + svc.duration;
    const endH = Math.floor(endMinutes / 60);
    const endM = endMinutes % 60;
    const endTime = `${String(endH).padStart(2, "0")}:${String(endM).padStart(2, "0")}`;
    const apptId = uid();

    insertAppt.run(apptId, appt.client, appt.staff, appt.branch, appt.firm, today, appt.start, endTime, svc.duration, appt.status);
    insertApptSvc.run(uid(), apptId, appt.service, svc.price);
  }
}
