import React, { useState, useMemo } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Search,
  Shield,
  Users,
  Building2,
  ShoppingCart,
  Layers,
  CheckCircle2,
  ArrowRight,
  Sun,
  Moon,
  Smartphone,
  Globe,
  KeyRound,
  Workflow
} from 'lucide-react';
import { Logo } from '../components/ui/Logo';
import { COMPANY_INFO } from '../config/companyInfo';

const ROLE_TABS = [
  { id: 'overview', label: 'Platform Overview & Workflows', icon: Workflow, badge: 'End-to-End' },
  { id: 'admin', label: 'Admin Portal', icon: Shield, badge: '12 Pages' },
  { id: 'distributor', label: 'Distributor Portal', icon: Users, badge: '6 Web • 5 Mobile' },
  { id: 'vendor', label: 'Vendor Portal', icon: Building2, badge: '3 Web • 4 Mobile' },
  { id: 'operator', label: 'Sales Operator POS', icon: ShoppingCart, badge: '4 Web • 5 Mobile' }
];

const MANUAL_SECTIONS = {
  overview: [
    {
      id: 'ov-roles',
      title: '1. Fixed Platform Roles & Access Control',
      platforms: ['Web Portal', 'Mobile App'],
      purpose:
        'UltraBlue+ enforces 4 fixed enterprise roles. Every user signs in from the Portal Login screen and is routed strictly to their authorized workspace.',
      steps: [
        'Admin — Full plant supervision across all 12 Admin modules (products, pricing, offers, distributors, operators, vendors, inventory, invoices, enquiries, reports).',
        'Distributor — Restricted to B2B catalog, official GST price list, requisitions, credit ledger, and KYC profile.',
        'Vendor — Restricted to inward purchase entries, outward sales entries, entry history, and mobile profile.',
        'Sales Operator — Scoped to their Assigned Depot for Fast Sales POS, B2B order fulfillment, live stock check, invoice records, and shift reconciliation.'
      ],
      notes: [
        'Role Mismatch Protection: Signing into the wrong role tab is blocked and prompts you to switch to your registered role tab.',
        'Account Status Guard: Self-registered accounts start as Pending Review and require Admin approval before login is permitted.'
      ]
    },
    {
      id: 'ov-auth',
      title: '2. Authentication, Self-Registration & GSTIN Lookup',
      platforms: ['Web Portal', 'Mobile App'],
      purpose:
        'Explains sign-in validation, self-registration for Distributors, Vendors, and Operators, and instant 15-character GSTIN auto-fill.',
      steps: [
        'Sign In: Select your role tab (Admin, Sales Operator, Distributor, or Vendor), enter Email and Password/PIN (minimum 4 characters), and click Sign In.',
        'Self-Register: Switch to the Register tab, choose Distributor, Vendor, or Sales Operator, fill Full Name, Email, 10-digit Mobile, Company/Station Name, and Password (minimum 6 characters).',
        'Instant GSTIN Verification: Distributors entering a 15-character GSTIN can auto-populate Company Name, District/City, State, Address, PAN, and Pincode.',
        'Session & Theme: Your session stays signed in securely on Web and Mobile. Use the Sun/Moon toggle in the top header to switch between Light and Dark themes.'
      ]
    },
    {
      id: 'ov-workflows',
      title: '3. End-to-End Cross-Role Business Workflows',
      platforms: ['Public Website', 'Admin', 'Distributor', 'Operator', 'Vendor'],
      purpose:
        'One-to-one traceability showing how actions in one role portal flow automatically into the next.',
      steps: [
        'Workflow A — B2B Distributor Order to Settlement: Distributor places a requisition (Order & Enquiry History, status PLACED) → Admin approves it (Admin → Distributor Accounts, status APPROVED) → Sales Operator loads the approved order in Fast Sales POS and bills via Full Paid, Full Credit, or Part Credit → Depot stock deducts and a GST invoice is generated → Credit debit appears in Distributor Credit Ledger → Admin records payment settlement.',
        'Workflow B — Public Lead to Quotation: Customer submits an enquiry on the Public Website → Admin reviews the lead (Admin → Customer Enquiries) → Admin builds a quotation (Product, Quoted Price, Valid Until) → Dispatches via WhatsApp, SMS, or Email (or rejects with a preset reason).',
        'Workflow C — Depot Inventory to Shift Close: Admin refills depot batch stock with Mfg/Exp dates (Admin → Inventory & Refills) → Operator verifies stock (Live Stock Check) → Operator bills retail/fleet customers with anti-overbill protection (Fast Sales POS) → Operator reconciles Cash/UPI/Card/Credit collections in IST (Shift Summary).',
        'Workflow D — Vendor Stock & Audit: Admin approves or creates a Vendor (Admin → Vendor Accounts) → Vendor logs inward Purchase Entry → Vendor logs outward Sales Entry → Vendor checks Entry History → Admin audits all vendor sales & purchases with CSV export (Admin → Vendor Sales & Purchases).'
      ],
      notes: [
        'Anti-Overbill Enforcement: POS billing prevents invoicing quantities greater than the live available batch stock at the operator’s assigned depot.'
      ]
    }
  ],

  admin: [
    {
      id: 'adm-1',
      title: 'Page 1: Executive Dashboard',
      platforms: ['Web Portal'],
      purpose:
        'Real-time command center summarizing plant revenue, multi-depot stock health, B2B distributor approvals, and active operator terminals.',
      steps: [
        'Review 4 live KPI Cards: Aggregated Sales Revenue (with verified bill count), Live Factory Inventory (with Low/Out-of-Stock alerts), Distributor Accounts (with Pending KYC count), and Sales Operators (active terminals).',
        'Check Quick Access Matrix cards for Catalogue & Pricing (active SKUs, 18% AUS 32 GST, live offers) and operational summaries.',
        'Use header quick buttons (Manage Products, Pricing Engine) or card action links to jump directly to any module.'
      ],
      notes: ['Low stock alert triggers automatically whenever available stock drops to or below the minimum threshold.']
    },
    {
      id: 'adm-2',
      title: 'Page 2: Products & Storefront',
      platforms: ['Web Portal'],
      purpose:
        'Manages the master UltraBlue+ product catalog published to the Public Website, Distributor Catalog, Operator POS, and Vendor Portal.',
      steps: [
        'Filter & Search: Search by product name, capacity, or SKU; filter by category (All, 20L Buckets, 5L Cans, 10L Cans, Cans, 210L Barrels, 1000L IBC Tanks, Bulk Tankers, Other).',
        'Add / Edit Product: Enter Name (min 2 chars), Short Name, Category, Capacity (e.g., 20 Litres), Badge, Best For, Features, MRP (> ₹0), B2B Distributor Price, Price Label, Default Qty, and Sort Order.',
        'Image Upload: Upload product images; the app automatically compresses images to WebP and saves them to the catalog.',
        'Drag-and-Drop Reorder: Drag products by the grip handle to set storefront display order.',
        'Toggle Visibility / Delete: Use the Eye icon to show or hide products on customer portals, or the Trash icon to delete.'
      ],
      notes: ['Click Pricing in the header to jump directly to the Pricing Engine for GST and pack-variant rates.']
    },
    {
      id: 'adm-3',
      title: 'Page 3: Pricing Engine',
      platforms: ['Web Portal'],
      purpose:
        'Configures wholesale distributor rates, MRP, dealer margin spreads, and GST taxation rules across every SKU variant.',
      steps: [
        'Search by SKU or product name, or click Export CSV to download the complete wholesale pricing schedule.',
        'Click Edit on any product to open the Pricing Matrix Modal.',
        'Set GST Rate (%) (default 18% for AUS 32 DEF) and Taxation Mode (GST Inclusive vs GST Exclusive).',
        'Edit each pack variant’s SKU, Pack Size, Volume (Litres), Standard MRP, Distributor Base Price, and Popular flag.',
        'Click Save. Updated rates immediately apply to POS Billing, Distributor Catalog, and Official Price Lists.'
      ],
      notes: ['Taxation mode (Inclusive vs Exclusive) governs how CGST and SGST are computed on POS and Vendor invoices.']
    },
    {
      id: 'adm-4',
      title: 'Page 4: Offers & Promotions',
      platforms: ['Web Portal'],
      purpose:
        'Broadcasts live promotional deals and coupon codes to Distributors, Operator POS Terminals, and the Public Storefront.',
      steps: [
        'Click + Create Promo Campaign.',
        'Enter Title, Promo Code (auto-uppercased, e.g., MONSOON10), Discount label (e.g., 10% OFF), Target Product, Target Audience, and Description.',
        'Submit to broadcast the offer live across all portals.',
        'Click the Trash icon on any campaign card to end the promotion immediately.'
      ],
      notes: ['Active promo codes appear inside the Sales Operator POS Coupon selector for instant checkout application.']
    },
    {
      id: 'adm-5',
      title: 'Page 5: Distributor Accounts',
      platforms: ['Web Portal'],
      purpose:
        'End-to-end B2B distributor management: approving B2B orders, reviewing KYC/GSTIN, managing territories, and recording credit settlements.',
      steps: [
        'B2B Purchase Orders Tab: Review incoming distributor requisitions (PLACED). Click Approve to release them to Sales Operators, or Reject.',
        'Distributor Directory Tab: Click + Add Distributor to onboard a partner (includes instant GSTIN Lookup and strict validation for email, 10-digit mobile, 15-char GSTIN, and credit limit).',
        'KYC Review Modal: Inspect GST details and approve, suspend, or reject distributor accounts.',
        'Credit Ledger & Settlement: Click Settle Credit to view a distributor’s ledger and record payments (UPI, NEFT/RTGS, Cash, Cheque).',
        'Manage Territories & Export: Add or edit States & Cities and export the distributor directory to CSV.'
      ],
      notes: ['Only APPROVED B2B orders appear in the Sales Operator POS Terminal for dispatch and billing.']
    },
    {
      id: 'adm-6',
      title: 'Page 6: Sales Operators',
      platforms: ['Web Portal'],
      purpose:
        'Creates depot POS operator accounts, assigns operators to dispensing hubs, resets terminal PINs, and manages depot locations.',
      steps: [
        'Click + Add Operator: Enter Full Name, Email, 10-digit Mobile, Terminal PIN/Password (min 4 chars), and Assigned Depot (select existing or create custom depot inline).',
        'Activate / Deactivate: Toggle operator login access.',
        'Reassign Depot: Transfer an operator to another plant or hub.',
        'Reset PIN: Issue a new terminal login PIN/password.',
        'Manage Depots Modal: Create, edit, toggle active status, or delete depots, and export the operator roster to CSV.'
      ],
      notes: ['Operators are strictly scoped to their Assigned Depot when billing in POS.']
    },
    {
      id: 'adm-7',
      title: 'Page 7: Vendor Accounts',
      platforms: ['Web Portal'],
      purpose:
        'Approves self-registered vendors, creates vendor accounts, resets vendor PINs, and links to vendor transaction audits.',
      steps: [
        'Monitor KPI cards for Pending Approvals, Active Vendors, and Total Vendor Sales Amount.',
        'Click + Add Vendor: Enter Full Name (min 3 chars), Email, 10-digit Mobile, Business/Shop Name, and Password/PIN (min 4 chars) to create an ACTIVE vendor.',
        'Approve / Suspend / Activate: Update vendor account status.',
        'Reset PIN: Issue a new login PIN for a vendor.',
        'View Entries (Eye icon): Jump directly to Vendor Sales & Purchases pre-filtered to that vendor.'
      ],
      notes: ['Self-registered vendors remain blocked at login until their status is set to ACTIVE.']
    },
    {
      id: 'adm-8',
      title: 'Page 8: Vendor Sales & Purchases',
      platforms: ['Web Portal'],
      purpose:
        'Audits all inward purchase entries and outward sales entries submitted by vendors.',
      steps: [
        'Toggle between Vendor Sales and Vendor Purchases.',
        'Filter by a specific vendor or view all vendors combined.',
        'Inspect itemized product lines, pack sizes, quantities, Customer/Supplier Bill No, Vehicle No, Payment Mode, Taxable Amount, GST, and Grand Total.',
        'Click Export CSV to download the sales or purchase entries register.'
      ],
      notes: ['Clicking the Eye icon in Vendor Accounts automatically opens this view filtered to that vendor.']
    },
    {
      id: 'adm-9',
      title: 'Page 9: Inventory & Refills',
      platforms: ['Web Portal'],
      purpose:
        'Tracks real-time batch inventory across all depots, records production/refill batches, and manages hub locations.',
      steps: [
        'Filter inventory by All or a specific Depot/Hub.',
        'Click + Refill Stock: Select Depot/Location, Product SKU, Batch Number, Quantity, Manufacturing Date, and Expiry Date (defaults to +1 year) to add stock.',
        'Click Manage Hubs: Register new depots (name, city, state, type, address, pincode, phone) or delete unused hubs.',
        'Monitor Status Badges (OPTIMAL, LOW_STOCK, OUT_OF_STOCK) and export inventory to CSV.'
      ],
      notes: ['Refilled batch quantities are immediately available for Sales Operator POS billing at that depot.']
    },
    {
      id: 'adm-10',
      title: 'Page 10: Sales & POS Invoices',
      platforms: ['Web Portal'],
      purpose:
        'Central ledger of all POS tax invoices generated across every depot and operator.',
      steps: [
        'Browse all invoices with Invoice No, Date, Customer/Fleet Name & Phone, Vehicle Reg, Depot/Hub, Operator, Payment Mode, Taxable Amount, GST, and Grand Total.',
        'Click any invoice to open the formatted Tax Invoice modal for preview, printing, PDF download, or WhatsApp sharing.',
        'Click Export Sales Invoices CSV to download the full invoice register.'
      ],
      notes: ['Includes both direct retail/fleet POS bills and fulfilled B2B distributor invoices.']
    },
    {
      id: 'adm-11',
      title: 'Page 11: Customer Enquiries',
      platforms: ['Web Portal'],
      purpose:
        'Triages commercial leads from the Public Website, generates formal quotations, and dispatches them via WhatsApp, SMS, or Email.',
      steps: [
        'Filter leads by status: ALL, NEW/PENDING, QUOTED, or REJECTED.',
        'Quote Action: Confirm Product Name, enter Quoted Price (₹), set Valid Until date, select dispatch channels (WhatsApp, SMS, Email), review live message preview, and submit.',
        'Reject Action: Choose a preset reason (Outside delivery territory, Below minimum order volume, Duplicate inquiry, Invalid contact details) or enter a custom note.',
        'Export enquiries to CSV for CRM follow-up.'
      ],
      notes: ['Live preview automatically formats both the short WhatsApp/SMS text and full Email quotation body.']
    },
    {
      id: 'adm-12',
      title: 'Page 12: Reports & Analytics',
      platforms: ['Web Portal'],
      purpose:
        'Executive financial intelligence, depot-by-depot performance matrix, GST breakdown, and printable PDF/CSV management reports.',
      steps: [
        'Select Time Range: TODAY, 7D, 30D, QTD, FY, or ALL.',
        'Select Depot Filter: ALL or any registered depot/hub.',
        'Review Gross Revenue, Total Volume (Litres), Total GST Tax, Taxable Value, Average Ticket Size, Average Litres/Ticket, and Total Credit Limit.',
        'Inspect the Depot Matrix breakdown and click Export PDF or Export CSV.'
      ],
      notes: ['All KPI cards and the Depot Matrix recalculate dynamically when changing Time Range or Depot filters.']
    }
  ],

  distributor: [
    {
      id: 'dist-1',
      title: 'Page 1: B2B Dashboard / Overview',
      platforms: ['Web Portal', 'Mobile App — Overview'],
      purpose:
        'Displays your B2B credit health, active factory promotions, order count, and quick shortcuts.',
      steps: [
        'View Credit KPIs: Approved Credit Limit, Outstanding Credit, Available Credit, and Total Requisitions.',
        'Check Active Factory Promotions broadcast by Admin.',
        'Use quick action buttons to jump to Products Catalog, Official Price List, Requisitions, or Credit Ledger.'
      ],
      notes: ['Credit metrics sync automatically with your distributor profile and operator B2B billing.']
    },
    {
      id: 'dist-2',
      title: 'Page 2: Products Catalog & Requisition Placement',
      platforms: ['Web Portal', 'Mobile App — Catalog'],
      purpose:
        'Browse wholesale UltraBlue+ products and submit B2B stock requisitions.',
      steps: [
        'Browse active products by packaging category (20L Buckets, 5L/10L Cans, 210L Barrels, 1000L IBC Tanks, Bulk Tankers) showing MRP and Wholesale Distributor Price.',
        'Click any product for Quick View specifications (ISO 22241-1, BIS IS 17042).',
        'Click Order Now, select Pack Size/SKU and Quantity (default 20), review estimated subtotal & GST, and submit.',
        'Order is created as PLACED and sent to Admin for approval.'
      ],
      notes: ['Once Admin approves the order, a Sales Operator can load and bill it at the depot POS.']
    },
    {
      id: 'dist-3',
      title: 'Page 3: Download Official GST Price List',
      platforms: ['Web Portal'],
      purpose:
        'Provides a live, GST-calculated wholesale rate card and downloadable official price list.',
      steps: [
        'Review the SKU-by-SKU table showing Product, Pack Size, MRP, Distributor Base Rate, GST % (18%), and Tax Mode (Inclusive/Exclusive).',
        'Click Download Official Price List or Export CSV for offline reference.'
      ],
      notes: ['Rates reflect the latest updates saved in Admin → Pricing Engine.']
    },
    {
      id: 'dist-4',
      title: 'Page 4: Order & Enquiry History',
      platforms: ['Web Portal', 'Mobile App — Requisitions'],
      purpose:
        'Tracks B2B requisitions across every lifecycle state: PLACED → APPROVED → BILLED/COMPLETED (or REJECTED).',
      steps: [
        'Monitor order status badges in real time.',
        'Inspect itemized quantities, pack sizes, and order totals.',
        'For BILLED/COMPLETED orders, open the Tax Invoice modal to print or download your verified GST Tax Invoice.'
      ],
      notes: ['Status updates automatically when Admin approves/rejects or when Operator completes POS billing.']
    },
    {
      id: 'dist-5',
      title: 'Page 5: Credit Ledger & Statement',
      platforms: ['Web Portal', 'Mobile App — Ledger'],
      purpose:
        'Transparent financial statement of all credit purchases (debits) and Admin-recorded settlements (credits).',
      steps: [
        'Check header summary: Total Credit Limit, Current Outstanding, and Available Credit.',
        'Review chronological Debit entries (created when an Operator bills your order on Full Credit or Part Credit) and Credit entries (created when Admin records your payment settlement).',
        'Export statement to CSV for accounting reconciliation.'
      ]
    },
    {
      id: 'dist-6',
      title: 'Page 6: Distributor Profile / KYC',
      platforms: ['Web Portal', 'Mobile App — Profile'],
      purpose:
        'Displays verified business identity, GSTIN compliance details, territory, and account status.',
      steps: [
        'Verify Enterprise Name, Contact Person, 15-char GSTIN, PAN, Business Type, and GST Status.',
        'Review assigned Territory City/State, Address, Pincode, and Account Status badge.',
        'On Mobile: Toggle Dark/Light theme, view Privacy Policy, or Sign Out.'
      ],
      notes: ['To update GSTIN or credit limit, contact Admin dispatch.']
    }
  ],

  vendor: [
    {
      id: 'vnd-1',
      title: 'Page 1: Purchase Entry (Inward)',
      platforms: ['Web Portal', 'Mobile App — Purchase'],
      purpose:
        'Logs inward DEF and lubricant stock purchases so vendor inventory and purchase ledgers stay up to date.',
      steps: [
        'Search active Admin-configured products by name, SKU, or pack size and add items to the Purchase Cart.',
        'Adjust quantities and unit rates; GST (CGST + SGST) calculates automatically.',
        'Optionally enter Supplier Bill No, select Payment Method (UPI, Cash, NEFT/RTGS, Card, Credit), and add Payment Reference/Notes.',
        'Click Save Purchase Entry. Updates vendor inventory and syncs to Admin → Vendor Sales & Purchases.'
      ],
      notes: ['Only active products configured by Admin appear in the selectable item list.']
    },
    {
      id: 'vnd-2',
      title: 'Page 2: Sales Entry (Outward POS)',
      platforms: ['Web Portal', 'Mobile App — Sales'],
      purpose:
        'Records outward retail/fleet sales with strict customer, mobile, and vehicle validation.',
      steps: [
        'Search and add product variants to the Sales Cart; review real-time Taxable Amount, CGST, SGST, and Grand Total.',
        'Enter mandatory Customer / Fleet Name (min 3 chars), 10-digit Indian Mobile (starts with 6–9), and Vehicle Registration No (e.g., OD05AX4892, 22BH1234AA, or Counter Sale).',
        'Select Payment Method and optional Payment Reference/Notes.',
        'Click Complete Sale Entry to generate a sale number and sync to Admin audit.'
      ],
      notes: ['Validation rules match the plant Sales Operator POS terminal.']
    },
    {
      id: 'vnd-3',
      title: 'Page 3: Entry History',
      platforms: ['Web Portal', 'Mobile App — History'],
      purpose:
        'Audit log of all recorded Purchase Entries and Sales Entries plus current vendor stock.',
      steps: [
        'Toggle between Sales History and Purchase History.',
        'View KPI totals for sales, purchases, and running vendor stock.',
        'Inspect individual entries with Entry No, Date, Customer/Supplier Bill No, Vehicle No, itemized products, Payment Mode, GST, and Grand Total.'
      ],
      notes: ['Admins can view and export your full history from Admin → Vendor Sales & Purchases.']
    },
    {
      id: 'vnd-4',
      title: 'Page 4 (Mobile): Vendor Profile',
      platforms: ['Mobile App — Profile'],
      purpose:
        'Displays vendor account details and app preferences.',
      steps: [
        'View Name, Email, Phone, Business/Organization Name, and Role badge.',
        'Toggle Light/Dark theme, open Privacy Policy, or Sign Out.'
      ],
      notes: ['Use the Web header profile menu for the same account & logout controls on desktop.']
    }
  ],

  operator: [
    {
      id: 'op-1',
      title: 'Page 1: Fast Sales POS (Retail/Fleet + B2B Fulfillment)',
      platforms: ['Web Portal', 'Mobile App — POS Billing'],
      purpose:
        'Live depot Point-of-Sale for direct retail/fleet billing and approved B2B distributor order fulfillment with strict anti-overbill protection.',
      steps: [
        'Direct Retail/Fleet Mode: Search depot products, add to cart (capped by live depot batch stock), optionally apply %/Flat discount or an active Admin Promo Coupon, enter Customer Name, 10-digit Phone, and Vehicle Reg No, select Payment Method (UPI, Cash, Card, Bank Transfer), and click Complete & Print Invoice.',
        'Approved B2B Order Mode: Select an APPROVED distributor requisition from the Approved B2B Orders list. Choose settlement mode: Full Paid (paid now), Full Credit (100% to Distributor Credit Ledger), or Part Credit (enter part payment amount + method; remainder to Credit Ledger), then generate the B2B GST Tax Invoice.',
        'Receipt Actions: Print thermal/A4 receipt, Download PDF, or Share directly via WhatsApp.'
      ],
      notes: [
        'Anti-Overbill Protection: The terminal blocks billing any quantity exceeding available stock at your assigned depot.',
        'Your depot selector is automatically locked to your Assigned Depot configured by Admin.'
      ]
    },
    {
      id: 'op-2',
      title: 'Page 2: Live Stock Check',
      platforms: ['Web Portal', 'Mobile App — Stock'],
      purpose:
        'Verifies real-time batch quantities, manufacturing/expiry dates, and low-stock thresholds at your assigned depot.',
      steps: [
        'Search stock by product name, SKU, or batch number.',
        'Check Available Stock, Minimum Threshold, Batch No, Mfg Date, Expiry Date, and Status Badge (OPTIMAL, LOW_STOCK, OUT_OF_STOCK).',
        'Request an Admin refill whenever items fall below threshold.'
      ],
      notes: ['Reflects live deductions immediately after every POS invoice.']
    },
    {
      id: 'op-3',
      title: 'Page 3: Invoice Records',
      platforms: ['Web Portal', 'Mobile App — Sales Slips'],
      purpose:
        'Searches and reprints any POS tax invoice generated at your depot.',
      steps: [
        'Browse chronological invoice records with Invoice No, Date/Time, Customer, Vehicle Reg, Payment Mode, and Grand Total.',
        'Click any invoice to open the Receipt modal to Reprint, Download PDF, or Share via WhatsApp.'
      ],
      notes: ['All invoices are also synced centrally to Admin → Sales & POS Invoices.']
    },
    {
      id: 'op-4',
      title: 'Page 4: Shift Summary & Cash Collection',
      platforms: ['Web Portal', 'Mobile App — Shift Close'],
      purpose:
        'Reconciles shift-wise collections across Cash, UPI, Card, and Credit in IST (Asia/Kolkata) and submits official shift-close records.',
      steps: [
        'Select Time Window: Today, Weekly, Monthly, or Custom Date Range (From/To in IST).',
        'Review collection breakdown: Total Invoices, Total Litres/Units, Cash Collected, UPI/Digital Collected, Credit Billed, and Gross Shift Revenue.',
        'Click Reconcile Shift to verify counted cash against system totals and submit the shift-close record.',
        'Review paginated Past Reconciliations below the summary.'
      ],
      notes: ['All date boundaries are normalized to IST (Asia/Kolkata) for accurate daily shift close.']
    },
    {
      id: 'op-5',
      title: 'Page 5 (Mobile): Operator Profile',
      platforms: ['Mobile App — Profile'],
      purpose:
        'Displays operator identity, assigned depot, and app preferences.',
      steps: [
        'Verify Operator Name, Email, Phone, Assigned Depot, and Role badge.',
        'Toggle Light/Dark theme, view Privacy Policy, or Sign Out.'
      ],
      notes: ['Contact Admin if you need a depot reassignment or terminal PIN reset.']
    }
  ]
};

export function UserManualsView({ onBack, onLoginClick }) {
  const [activeRole, setActiveRole] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('ub_theme');
    return saved ? saved === 'dark' : false;
  });

  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      localStorage.setItem('ub_theme', next ? 'dark' : 'light');
      document.documentElement.setAttribute('data-theme', next ? 'dark' : 'light');
      return next;
    });
  };

  const sections = useMemo(() => {
    const list = MANUAL_SECTIONS[activeRole] || [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (sec) =>
        sec.title.toLowerCase().includes(q) ||
        sec.purpose.toLowerCase().includes(q) ||
        sec.steps.some((s) => s.toLowerCase().includes(q)) ||
        (sec.notes && sec.notes.some((n) => n.toLowerCase().includes(q)))
    );
  }, [activeRole, searchQuery]);

  const colors = isDark
    ? {
      bg: '#040D1E',
      surface: '#0B192F',
      card: '#0F223D',
      border: '#1E3A5F',
      text: '#F8FAFC',
      muted: '#94A3B8',
      accent: '#00C8F5',
      accentBg: 'rgba(0, 200, 245, 0.12)',
      noteBg: 'rgba(255, 180, 0, 0.08)',
      noteBorder: 'rgba(255, 180, 0, 0.35)'
    }
    : {
      bg: '#F8FAFC',
      surface: '#FFFFFF',
      card: '#FFFFFF',
      border: '#E2E8F0',
      text: '#0F172A',
      muted: '#475569',
      accent: '#0056B3',
      accentBg: 'rgba(0, 86, 179, 0.08)',
      noteBg: '#FFFBEB',
      noteBorder: '#FDE68A'
    };

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: colors.bg, color: colors.text }}>
      {/* Sticky Top Header */}
      <header
        style={{
          backgroundColor: '#040D1E',
          borderBottom: '1px solid #13274F',
          padding: '12px 24px',
          position: 'sticky',
          top: 0,
          zIndex: 30
        }}
      >
        <div
          style={{
            maxWidth: '1280px',
            margin: '0 auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            flexWrap: 'wrap'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <Logo size="small" variant="dark" />
            <div style={{ borderLeft: '1px solid rgba(255,255,255,0.15)', paddingLeft: '14px' }}>
              <div style={{ fontSize: '14px', fontWeight: 800, color: '#FFFFFF' }}>
                User Manuals
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            {/* Search Box */}
            <div style={{ position: 'relative' }}>
              <Search
                size={14}
                style={{
                  position: 'absolute',
                  left: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#94A3B8'
                }}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search pages, features, steps..."
                style={{
                  padding: '7px 12px 7px 30px',
                  borderRadius: '8px',
                  border: '1px solid rgba(255,255,255,0.18)',
                  backgroundColor: 'rgba(255,255,255,0.07)',
                  color: '#FFFFFF',
                  fontSize: '12px',
                  width: '220px',
                  outline: 'none'
                }}
              />
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '34px',
                height: '34px',
                borderRadius: '8px',
                border: '1px solid rgba(255,255,255,0.18)',
                backgroundColor: 'rgba(255,255,255,0.07)',
                color: isDark ? '#FBBF24' : '#7DD3FC',
                cursor: 'pointer'
              }}
            >
              {isDark ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            {onLoginClick && (
              <button
                type="button"
                onClick={onLoginClick}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 14px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#00C8F5',
                  color: '#040D1E',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                <KeyRound size={14} />
                Portal Login
              </button>
            )}

            <button
              type="button"
              onClick={onBack}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 14px',
                borderRadius: '8px',
                border: '1px solid rgba(255,255,255,0.2)',
                backgroundColor: 'rgba(255,255,255,0.08)',
                color: '#FFFFFF',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              <ArrowLeft size={14} />
              Back to Website
            </button>
          </div>
        </div>
      </header>

      {/* Role Selector Bar */}
      <div
        style={{
          backgroundColor: colors.surface,
          borderBottom: `1px solid ${colors.border}`,
          padding: '12px 24px'
        }}
      >
        <div
          style={{
            maxWidth: '1280px',
            margin: '0 auto',
            display: 'flex',
            gap: '10px',
            overflowX: 'auto',
            paddingBottom: '2px'
          }}
        >
          {ROLE_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeRole === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveRole(tab.id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '9px 14px',
                  borderRadius: '10px',
                  border: `1px solid ${isActive ? colors.accent : colors.border}`,
                  backgroundColor: isActive ? colors.accentBg : 'transparent',
                  color: isActive ? colors.accent : colors.text,
                  fontSize: '13px',
                  fontWeight: isActive ? 700 : 600,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap'
                }}
              >
                <Icon size={16} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Layout: Left Page Index + Right Manual Cards */}
      <main
        style={{
          maxWidth: '1280px',
          margin: '0 auto',
          padding: '24px',
          display: 'grid',
          gridTemplateColumns: 'minmax(240px, 280px) 1fr',
          gap: '24px',
          alignItems: 'start'
        }}
        className="user-manuals-grid"
      >
        {/* Left Sticky Table of Contents */}
        <aside
          style={{
            backgroundColor: colors.card,
            border: `1px solid ${colors.border}`,
            borderRadius: '12px',
            padding: '16px',
            position: 'sticky',
            top: '84px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            <BookOpen size={16} color={colors.accent} />
            <span style={{ fontSize: '12px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Page Index ({sections.length})
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {sections.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => scrollToSection(sec.id)}
                style={{
                  textAlign: 'left',
                  padding: '8px 10px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: 'transparent',
                  color: colors.text,
                  fontSize: '12.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '6px'
                }}
              >
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {sec.title}
                </span>
                <ArrowRight size={13} color={colors.muted} style={{ flexShrink: 0 }} />
              </button>
            ))}
            {sections.length === 0 && (
              <p style={{ fontSize: '12px', color: colors.muted, margin: 0 }}>
                No matching pages for &ldquo;{searchQuery}&rdquo;.
              </p>
            )}
          </div>
        </aside>

        {/* Right Manual Pages */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', minWidth: 0 }}>
          {sections.map((sec) => (
            <section
              key={sec.id}
              id={sec.id}
              style={{
                backgroundColor: colors.card,
                border: `1px solid ${colors.border}`,
                borderRadius: '14px',
                padding: '22px 24px',
                scrollMarginTop: '84px'
              }}
            >
              {/* Title */}
              <div style={{ marginBottom: '10px' }}>
                <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: colors.text }}>
                  {sec.title}
                </h2>
              </div>

              {/* Platform Labels */}
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '12px' }}>
                {sec.platforms.map((p, idx) => (
                  <span
                    key={idx}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      fontSize: '11.5px',
                      fontWeight: 600,
                      color: colors.muted
                    }}
                  >
                    {p.includes('Mobile') ? <Smartphone size={12} /> : <Globe size={12} />}
                    {p}
                  </span>
                ))}
              </div>

              {/* Purpose */}
              <p style={{ margin: '0 0 14px 0', fontSize: '13.5px', lineHeight: 1.6, color: colors.muted }}>
                {sec.purpose}
              </p>

              {/* Step-by-Step Operations */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
                <div style={{ fontSize: '12px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em', color: colors.accent }}>
                  End-to-End Operations
                </div>
                {sec.steps.map((step, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '10px',
                      fontSize: '13.5px',
                      lineHeight: 1.55,
                      color: colors.text
                    }}
                  >
                    <CheckCircle2 size={16} color={colors.accent} style={{ marginTop: '3px', flexShrink: 0 }} />
                    <span>{step}</span>
                  </div>
                ))}
              </div>

              {/* Important Notes */}
              {sec.notes && sec.notes.length > 0 && (
                <div
                  style={{
                    marginTop: '16px',
                    padding: '12px 14px',
                    borderRadius: '10px',
                    backgroundColor: colors.noteBg,
                    border: `1px solid ${colors.noteBorder}`,
                    fontSize: '12.5px',
                    lineHeight: 1.55,
                    color: colors.text
                  }}
                >
                  <strong style={{ display: 'block', marginBottom: '4px' }}>Operational Notes:</strong>
                  {sec.notes.map((n, idx) => (
                    <div key={idx}>• {n}</div>
                  ))}
                </div>
              )}
            </section>
          ))}

          {/* Footer Company Info */}
          <footer
            style={{
              padding: '16px 20px',
              borderRadius: '12px',
              border: `1px solid ${colors.border}`,
              backgroundColor: colors.surface,
              fontSize: '12px',
              color: colors.muted,
              display: 'flex',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '8px'
            }}
          >
            <span>
              <strong>{COMPANY_INFO.brandName}</strong> • {COMPANY_INFO.name} ({COMPANY_INFO.plantAddress})
            </span>
            <span>
              Support: {COMPANY_INFO.salesHotline} • {COMPANY_INFO.email}
            </span>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default UserManualsView;
