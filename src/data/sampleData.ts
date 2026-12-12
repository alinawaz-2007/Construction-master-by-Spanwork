import { ProjectState } from '../types/construction';

export const SAMPLE_FLOORPLAN_A101_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" width="1200" height="800">
  <rect width="1200" height="800" fill="#FCFDFE" />
  <defs>
    <pattern id="gridMinor" width="25" height="25" patternUnits="userSpaceOnUse">
      <path d="M 25 0 L 0 0 0 25" fill="none" stroke="#EEF2F6" stroke-width="0.75" />
    </pattern>
    <pattern id="gridMajor" width="100" height="100" patternUnits="userSpaceOnUse">
      <rect width="100" height="100" fill="url(#gridMinor)" />
      <path d="M 100 0 L 0 0 0 100" fill="none" stroke="#E2E8F0" stroke-width="1" />
    </pattern>
  </defs>
  <rect x="60" y="60" width="920" height="660" fill="url(#gridMajor)" />

  <!-- Structural Grid Lines -->
  <g stroke="#94A3B8" stroke-width="1" stroke-dasharray="6 4">
    <line x1="120" y1="70" x2="120" y2="700" />
    <line x1="340" y1="70" x2="340" y2="700" />
    <line x1="560" y1="70" x2="560" y2="700" />
    <line x1="780" y1="70" x2="780" y2="700" />
    <line x1="940" y1="70" x2="940" y2="700" />
    <line x1="80" y1="120" x2="960" y2="120" />
    <line x1="80" y1="340" x2="960" y2="340" />
    <line x1="80" y1="540" x2="960" y2="540" />
    <line x1="80" y1="670" x2="960" y2="670" />
  </g>

  <!-- Grid Bubbles -->
  <g font-family="monospace" font-size="13" font-weight="700" fill="#1E293B" text-anchor="middle">
    <circle cx="120" cy="52" r="14" fill="#FFFFFF" stroke="#334155" stroke-width="1.5" /><text x="120" y="57">A</text>
    <circle cx="340" cy="52" r="14" fill="#FFFFFF" stroke="#334155" stroke-width="1.5" /><text x="340" y="57">B</text>
    <circle cx="560" cy="52" r="14" fill="#FFFFFF" stroke="#334155" stroke-width="1.5" /><text x="560" y="57">C</text>
    <circle cx="780" cy="52" r="14" fill="#FFFFFF" stroke="#334155" stroke-width="1.5" /><text x="780" y="57">D</text>
    <circle cx="940" cy="52" r="14" fill="#FFFFFF" stroke="#334155" stroke-width="1.5" /><text x="940" y="57">E</text>
    <circle cx="55" cy="120" r="14" fill="#FFFFFF" stroke="#334155" stroke-width="1.5" /><text x="55" y="125">1</text>
    <circle cx="55" cy="340" r="14" fill="#FFFFFF" stroke="#334155" stroke-width="1.5" /><text x="55" y="345">2</text>
    <circle cx="55" cy="540" r="14" fill="#FFFFFF" stroke="#334155" stroke-width="1.5" /><text x="55" y="545">3</text>
    <circle cx="55" cy="670" r="14" fill="#FFFFFF" stroke="#334155" stroke-width="1.5" /><text x="55" y="675">4</text>
  </g>

  <!-- Exterior Walls -->
  <rect x="120" y="120" width="820" height="550" fill="none" stroke="#0F172A" stroke-width="8" />
  <!-- Interior Curtain & Partition Walls -->
  <g stroke="#1E293B" stroke-width="4" fill="none">
    <!-- Main Lobby Corridor -->
    <line x1="120" y1="340" x2="450" y2="340" />
    <line x1="510" y1="340" x2="940" y2="340" />
    <!-- Retail Bay 1 & 2 -->
    <line x1="340" y1="120" x2="340" y2="340" />
    <line x1="780" y1="120" x2="780" y2="340" />
    <!-- Core / Lift Shafts -->
    <rect x="440" y="150" width="240" height="150" fill="#F1F5F9" stroke="#0F172A" stroke-width="5" />
    <line x1="520" y1="150" x2="520" y2="300" stroke="#334155" stroke-width="3" />
    <line x1="600" y1="150" x2="600" y2="300" stroke="#334155" stroke-width="3" />
    <!-- South Zones -->
    <line x1="340" y1="430" x2="340" y2="670" />
    <line x1="560" y1="430" x2="560" y2="670" />
    <line x1="780" y1="430" x2="780" y2="670" />
    <line x1="120" y1="430" x2="940" y2="430" />
    <!-- MEP / Electrical Room -->
    <rect x="780" y="540" width="160" height="130" fill="#FEF3C7" fill-opacity="0.35" stroke="#0F172A" stroke-width="4" />
  </g>

  <!-- Elevator Crosses & Staircase Treads -->
  <g stroke="#475569" stroke-width="1.5" fill="none">
    <line x1="440" y1="150" x2="520" y2="300" /><line x1="520" y1="150" x2="440" y2="300" />
    <line x1="520" y1="150" x2="600" y2="300" /><line x1="600" y1="150" x2="520" y2="300" />
    <!-- Stair Treads -->
    <line x1="600" y1="175" x2="680" y2="175" />
    <line x1="600" y1="195" x2="680" y2="195" />
    <line x1="600" y1="215" x2="680" y2="215" />
    <line x1="600" y1="235" x2="680" y2="235" />
    <line x1="600" y1="255" x2="680" y2="255" />
    <line x1="600" y1="275" x2="680" y2="275" />
  </g>

  <!-- Concrete Columns -->
  <g fill="#0F172A">
    <rect x="112" y="112" width="16" height="16" /><rect x="332" y="112" width="16" height="16" />
    <rect x="552" y="112" width="16" height="16" /><rect x="772" y="112" width="16" height="16" />
    <rect x="932" y="112" width="16" height="16" />
    <rect x="112" y="332" width="16" height="16" /><rect x="332" y="332" width="16" height="16" />
    <rect x="552" y="332" width="16" height="16" /><rect x="772" y="332" width="16" height="16" />
    <rect x="932" y="332" width="16" height="16" />
    <rect x="112" y="532" width="16" height="16" /><rect x="332" y="532" width="16" height="16" />
    <rect x="552" y="532" width="16" height="16" /><rect x="772" y="532" width="16" height="16" />
    <rect x="932" y="532" width="16" height="16" />
    <rect x="112" y="662" width="16" height="16" /><rect x="332" y="662" width="16" height="16" />
    <rect x="552" y="662" width="16" height="16" /><rect x="772" y="662" width="16" height="16" />
    <rect x="932" y="662" width="16" height="16" />
  </g>

  <!-- Door Swings -->
  <g stroke="#2563EB" stroke-width="1.5" fill="none">
    <path d="M 450 340 A 60 60 0 0 1 510 280" stroke-dasharray="4 3" />
    <line x1="450" y1="340" x2="450" y2="280" stroke="#0F172A" stroke-width="2.5" />
    <path d="M 220 430 A 45 45 0 0 0 265 475" stroke-dasharray="4 3" />
    <line x1="220" y1="430" x2="220" y2="475" stroke="#0F172A" stroke-width="2" />
  </g>

  <!-- Room Labels -->
  <g font-family="sans-serif" fill="#0F172A" text-anchor="middle">
    <text x="230" y="220" font-size="16" font-weight="700">RETAIL ANCHOR A</text>
    <text x="230" y="242" font-size="12" fill="#475569">RM 101 · 2,420 SF</text>

    <text x="480" y="230" font-size="11" font-weight="700">LIFT 01</text>
    <text x="560" y="230" font-size="11" font-weight="700">LIFT 02</text>
    <text x="640" y="230" font-size="11" font-weight="700">STAIR A</text>

    <text x="860" y="220" font-size="16" font-weight="700">BANKING HALL</text>
    <text x="860" y="242" font-size="12" fill="#475569">RM 102 · 1,850 SF</text>

    <text x="530" y="392" font-size="15" font-weight="700" letter-spacing="2">MAIN CONCOURSE &amp; ATRIUM CORRIDOR</text>

    <text x="230" y="550" font-size="15" font-weight="700">CAFE &amp; LOUNGE</text>
    <text x="230" y="570" font-size="12" fill="#475569">RM 103 · 1,680 SF</text>

    <text x="450" y="550" font-size="15" font-weight="700">SECURITY &amp; BMS</text>
    <text x="450" y="570" font-size="12" fill="#475569">RM 104 · 920 SF</text>

    <text x="670" y="550" font-size="15" font-weight="700">LOADING DOCK BAY</text>
    <text x="670" y="570" font-size="12" fill="#475569">RM 105 · 1,400 SF</text>

    <text x="860" y="600" font-size="14" font-weight="700">MAIN LV / MEP</text>
    <text x="860" y="620" font-size="11" fill="#475569">RM 106 · FIRE RATED</text>
  </g>

  <!-- Dimension Lines -->
  <g stroke="#64748B" stroke-width="1" font-family="monospace" font-size="11" fill="#475569">
    <line x1="120" y1="710" x2="940" y2="710" />
    <line x1="120" y1="702" x2="120" y2="718" />
    <line x1="340" y1="702" x2="340" y2="718" />
    <line x1="560" y1="702" x2="560" y2="718" />
    <line x1="780" y1="702" x2="780" y2="718" />
    <line x1="940" y1="702" x2="940" y2="718" />
    <text x="230" y="726" text-anchor="middle">28'-0"</text>
    <text x="450" y="726" text-anchor="middle">28'-0"</text>
    <text x="670" y="726" text-anchor="middle">28'-0"</text>
    <text x="860" y="726" text-anchor="middle">22'-0"</text>
  </g>

  <!-- Architectural Title Block -->
  <g transform="translate(990, 60)">
    <rect x="0" y="0" width="180" height="660" fill="#F8FAFC" stroke="#0F172A" stroke-width="2" />
    <line x1="0" y1="180" x2="180" y2="180" stroke="#0F172A" stroke-width="1.5" />
    <line x1="0" y1="380" x2="180" y2="380" stroke="#0F172A" stroke-width="1.5" />
    <line x1="0" y1="540" x2="180" y2="540" stroke="#0F172A" stroke-width="1.5" />
    <text x="90" y="38" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="800" fill="#0F172A">SPANWORK</text>
    <text x="90" y="56" text-anchor="middle" font-family="sans-serif" font-size="10" fill="#475569">CONSTRUCTION MASTER</text>
    <text x="16" y="100" font-family="sans-serif" font-size="10" font-weight="700" fill="#64748B">PROJECT</text>
    <text x="16" y="118" font-family="sans-serif" font-size="11" font-weight="700" fill="#0F172A">Margalla Plaza</text>
    <text x="16" y="134" font-family="sans-serif" font-size="11" fill="#334155">Phase 1 · F-10</text>
    <text x="16" y="210" font-family="sans-serif" font-size="10" font-weight="700" fill="#64748B">DRAWING TITLE</text>
    <text x="16" y="232" font-family="sans-serif" font-size="12" font-weight="700" fill="#0F172A">Ground Floor</text>
    <text x="16" y="250" font-family="sans-serif" font-size="12" font-weight="700" fill="#0F172A">Architectural Plan</text>
    <text x="16" y="290" font-family="sans-serif" font-size="10" fill="#475569">SCALE: 1/8" = 1'-0"</text>
    <text x="16" y="310" font-family="sans-serif" font-size="10" fill="#475569">ISSUE: FOR CONST.</text>
    <text x="16" y="410" font-family="sans-serif" font-size="10" font-weight="700" fill="#64748B">REVISIONS</text>
    <text x="16" y="432" font-family="monospace" font-size="10" fill="#0F172A">REV 03 · 2026-11-18</text>
    <text x="16" y="450" font-family="sans-serif" font-size="10" fill="#475569">Core shaft update</text>
    <text x="16" y="472" font-family="monospace" font-size="10" fill="#0F172A">REV 02 · 2026-10-02</text>
    <text x="16" y="490" font-family="sans-serif" font-size="10" fill="#475569">MEP door widening</text>
    <text x="16" y="575" font-family="sans-serif" font-size="10" font-weight="700" fill="#64748B">SHEET NO.</text>
    <text x="90" y="622" text-anchor="middle" font-family="monospace" font-size="32" font-weight="800" fill="#0F172A">A-101</text>
  </g>
</svg>`;

export const SAMPLE_FLOORPLAN_S102_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" width="1200" height="800">
  <rect width="1200" height="800" fill="#F8FAFC" />
  <rect x="60" y="60" width="920" height="660" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1" />
  <!-- Podium Slab Outline -->
  <rect x="120" y="120" width="820" height="550" fill="#F1F5F9" fill-opacity="0.4" stroke="#0F172A" stroke-width="4" />
  <!-- Primary Beams -->
  <g stroke="#1D4ED8" stroke-width="4">
    <line x1="120" y1="120" x2="940" y2="120" />
    <line x1="120" y1="340" x2="940" y2="340" />
    <line x1="120" y1="540" x2="940" y2="540" />
    <line x1="120" y1="670" x2="940" y2="670" />
    <line x1="120" y1="120" x2="120" y2="670" />
    <line x1="340" y1="120" x2="340" y2="670" />
    <line x1="560" y1="120" x2="560" y2="670" />
    <line x1="780" y1="120" x2="780" y2="670" />
    <line x1="940" y1="120" x2="940" y2="670" />
  </g>
  <!-- Secondary Joists -->
  <g stroke="#60A5FA" stroke-width="1.5" stroke-dasharray="8 4">
    <line x1="230" y1="120" x2="230" y2="670" />
    <line x1="450" y1="120" x2="450" y2="670" />
    <line x1="670" y1="120" x2="670" y2="670" />
    <line x1="860" y1="120" x2="860" y2="670" />
  </g>
  <!-- Shear Wall Core -->
  <rect x="440" y="150" width="240" height="150" fill="#DBEAFE" stroke="#1E3A8A" stroke-width="5" />
  <g font-family="monospace" font-size="12" font-weight="700" fill="#1E3A8A">
    <text x="560" y="218" text-anchor="middle">SHEAR CORE SW-1</text>
    <text x="560" y="238" text-anchor="middle">12" RC WALL · 6000 PSI</text>
    <text x="230" y="330" text-anchor="middle">PB-1 (24x36)</text>
    <text x="450" y="330" text-anchor="middle">PB-2 (24x36)</text>
    <text x="670" y="530" text-anchor="middle">PT-SLAB 9" THK</text>
    <text x="230" y="530" text-anchor="middle">DROP PANEL DP-4</text>
  </g>
  <!-- Title Block -->
  <g transform="translate(990, 60)">
    <rect x="0" y="0" width="180" height="660" fill="#F8FAFC" stroke="#0F172A" stroke-width="2" />
    <text x="90" y="45" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="800" fill="#0F172A">SPANWORK</text>
    <text x="16" y="130" font-family="sans-serif" font-size="11" font-weight="700" fill="#0F172A">Margalla Plaza</text>
    <text x="16" y="220" font-family="sans-serif" font-size="12" font-weight="700" fill="#0F172A">Level 2 Podium</text>
    <text x="16" y="240" font-family="sans-serif" font-size="12" font-weight="700" fill="#0F172A">Structural Framing</text>
    <text x="16" y="575" font-family="sans-serif" font-size="10" font-weight="700" fill="#64748B">SHEET NO.</text>
    <text x="90" y="622" text-anchor="middle" font-family="monospace" font-size="32" font-weight="800" fill="#0F172A">S-102</text>
  </g>
</svg>`;

export const INITIAL_PROJECT_STATE: ProjectState = {
  schemaVersion: 1,
  lastUpdated: '2026-12-12T10:30:00Z',
  project: {
    projectName: 'Margalla Commercial Plaza - Phase 1',
    projectCode: 'SW-MCP-2026',
    siteLocation: 'Sector F-10 Markaz, Plot 14-B, Islamabad',
    client: 'Margalla Holdings Pvt. Ltd.',
    projectManager: 'Tariq Mahmood, PE',
    superintendent: 'Kamran Siddiqui',
    startDate: '2026-09-01',
    completionDate: '2027-06-30',
    contractType: 'GMP · Commercial Mixed-Use (G+6)',
    description:
      '7-story reinforced concrete commercial podium and office tower with dual-basement parking, curtain wall facade, and central chiller plant.',
  },
  subcontractors: [
    {
      id: 'sub-1',
      companyName: 'Potohar Structural Builders',
      trade: 'Structural Concrete',
      licenseNumber: 'PEC-C2-88412',
      contractValue: 920000,
      status: 'Active',
      primaryContact: 'Bilal Qureshi',
      contactRole: 'Senior Project Engineer',
      phone: '+92 300 551 4402',
      email: 'b.qureshi@potoharbuilders.pk',
      address: 'Plot 22, Industrial Area I-9/3, Islamabad',
      insuranceCarrier: 'EFU General Insurance',
      policyNumber: 'EFU-CGL-992104',
      insuranceExpiry: '2027-04-15',
      coverageAmount: 2000000,
      notes: 'Responsible for shear core, PT slabs, and podium columns.',
    },
    {
      id: 'sub-2',
      companyName: 'Indus MEP & HVAC Systems',
      trade: 'MEP / HVAC',
      licenseNumber: 'PEC-ME-44109',
      contractValue: 540000,
      status: 'Active',
      primaryContact: 'Sadia Farooq',
      contactRole: 'MEP Coordination Lead',
      phone: '+92 321 884 1920',
      email: 'sadia@indusmep.com',
      address: 'Suite 404, Blue Area, Islamabad',
      insuranceCarrier: 'Adamjee Insurance',
      policyNumber: 'ADM-ENG-77312',
      insuranceExpiry: '2026-12-28',
      coverageAmount: 1500000,
      notes: 'Insurance renewal notice sent — expires in 16 days.',
    },
    {
      id: 'sub-3',
      companyName: 'Khyber Power & Switchgear',
      trade: 'Electrical',
      licenseNumber: 'PEC-EE-31054',
      contractValue: 385000,
      status: 'Active',
      primaryContact: 'Usman Afridi',
      contactRole: 'Master Electrician',
      phone: '+92 333 912 7701',
      email: 'usman@khyberpower.pk',
      address: '19-A Chaklala Scheme III, Rawalpindi',
      insuranceCarrier: 'Jubilee General',
      policyNumber: 'JUB-WC-55102',
      insuranceExpiry: '2027-08-30',
      coverageAmount: 1000000,
      notes: 'Main LV panelboard, generator sync, and riser busways.',
    },
    {
      id: 'sub-4',
      companyName: 'Al-Noor Curtain Wall & Glazing',
      trade: 'Facade & Glazing',
      licenseNumber: 'PEC-C4-19820',
      contractValue: 410000,
      status: 'Onboarding',
      primaryContact: 'Hamza Raza',
      contactRole: 'Facade PM',
      phone: '+92 301 442 6618',
      email: 'h.raza@alnoorglazing.com',
      address: 'Sundar Industrial Estate, Lahore',
      insuranceCarrier: 'Askari Insurance',
      policyNumber: 'ASK-GLZ-20194',
      insuranceExpiry: '2026-11-30',
      coverageAmount: 1000000,
      notes: 'Policy expired Nov 30 — hold site mobilization until COI updated.',
    },
    {
      id: 'sub-5',
      companyName: 'Capital Fire & Plumbing Co.',
      trade: 'Plumbing & Fire',
      licenseNumber: 'PEC-PF-60211',
      contractValue: 265000,
      status: 'Active',
      primaryContact: 'Noman Sheikh',
      contactRole: 'Site Supervisor',
      phone: '+92 345 210 9084',
      email: 'noman@capitalfire.pk',
      address: 'G-11 Markaz, Islamabad',
      insuranceCarrier: 'EFU General Insurance',
      policyNumber: 'EFU-PLM-88120',
      insuranceExpiry: '2027-05-20',
      coverageAmount: 1000000,
      notes: 'NFPA-13 sprinkler risers and domestic booster pumps.',
    },
    {
      id: 'sub-6',
      companyName: 'Safa Interior Finishes',
      trade: 'Finishes & Drywall',
      licenseNumber: 'PEC-C5-72018',
      contractValue: 215000,
      status: 'Active',
      primaryContact: 'Ayesha Malik',
      contactRole: 'Operations Director',
      phone: '+92 312 778 3390',
      email: 'ayesha@safafinishes.pk',
      address: 'Sector F-7/2, Islamabad',
      insuranceCarrier: 'Jubilee General',
      policyNumber: 'JUB-FIN-40912',
      insuranceExpiry: '2027-09-01',
      coverageAmount: 750000,
      notes: 'Fire-rated shaft walls, acoustic ceilings, and terrazzo lobby.',
    },
  ],
  blueprints: [
    {
      id: 'bp-1',
      sheetNumber: 'A-101',
      title: 'Ground Floor Architectural & Core Layout',
      revision: 'Rev 03',
      discipline: 'Architectural',
      uploadedAt: '2026-11-18',
      imageType: 'svg-markup',
      source: SAMPLE_FLOORPLAN_A101_SVG,
    },
    {
      id: 'bp-2',
      sheetNumber: 'S-102',
      title: 'Level 2 Podium Structural Framing Plan',
      revision: 'Rev 02',
      discipline: 'Structural',
      uploadedAt: '2026-11-24',
      imageType: 'svg-markup',
      source: SAMPLE_FLOORPLAN_S102_SVG,
    },
  ],
  blueprintPins: [
    {
      id: 'pin-1',
      sheetId: 'bp-1',
      xPercent: 72,
      yPercent: 76,
      category: 'rfi',
      title: 'RFI-001: LV Busway Conduit Penetration',
      description: 'Verify firestop sleeve diameter through RM 106 north rated wall.',
      assignee: 'Usman Afridi (Khyber Power)',
      dueDate: '2026-12-16',
      status: 'Open',
      photos: [],
    },
    {
      id: 'pin-2',
      sheetId: 'bp-1',
      xPercent: 45,
      yPercent: 28,
      category: 'punch',
      title: 'P-101: Lift Shaft 01 Plumb Tolerance',
      description: 'Honeycombing & 14mm formwork offset near Lift 01 header beam.',
      assignee: 'Bilal Qureshi (Potohar Structural)',
      dueDate: '2026-12-18',
      status: 'Open',
      photos: [],
    },
    {
      id: 'pin-3',
      sheetId: 'bp-1',
      xPercent: 56,
      yPercent: 68,
      category: 'safety',
      title: 'Guardrail Missing at Loading Dock Edge',
      description: 'Temporary perimeter guardrail removed during rebar offload. Reinstall immediately.',
      assignee: 'Kamran Siddiqui',
      dueDate: '2026-12-13',
      status: 'In Review',
      photos: [],
    },
    {
      id: 'pin-4',
      sheetId: 'bp-2',
      xPercent: 46,
      yPercent: 28,
      category: 'rfi',
      title: 'RFI-003: Shear Core Link Beam Rebar',
      description: 'Coupler spacing conflict with embedded MEP sleeve at SW-1.',
      assignee: 'Bilal Qureshi (Potohar Structural)',
      dueDate: '2026-12-15',
      status: 'Open',
      photos: [],
    },
  ],
  rfis: [
    {
      id: 'rfi-1',
      rfiNumber: 'RFI-001',
      subject: 'LV Busway Conduit Penetration at Room 106 Fire Wall',
      specSection: '26 05 33 · Raceway & Boxes',
      question:
        'Drawing A-101 indicates a 2-hour fire-rated enclosure for RM 106. Confirm approved UL firestop assembly for the 4x 100mm busway sleeves entering from the main concourse.',
      submittedBy: 'Usman Afridi',
      assignedTo: 'Khyber Power & Switchgear',
      subcontractorId: 'sub-3',
      submittedDate: '2026-12-04',
      dueDate: '2026-12-15',
      costImpact: 'None',
      scheduleImpact: 'TBD',
      status: 'Open',
      officialResponse: '',
      respondedBy: '',
      respondedDate: '',
    },
    {
      id: 'rfi-2',
      rfiNumber: 'RFI-002',
      subject: 'Chilled Water Riser Isolation Valve Clearance in Shaft B',
      specSection: '23 21 13 · Hydronic Piping',
      question:
        '300mm insulated CHW supply riser interferes with fire sprinkler main by 65mm at Grid C-2. Requesting permission to offset sprinkler main 150mm west.',
      submittedBy: 'Sadia Farooq',
      assignedTo: 'Indus MEP & HVAC Systems',
      subcontractorId: 'sub-2',
      submittedDate: '2026-12-01',
      dueDate: '2026-12-11',
      costImpact: 'None',
      scheduleImpact: 'None',
      status: 'Answered',
      officialResponse:
        'Approved to offset sprinkler main 150mm west using grooved elbows. Maintain minimum 50mm clearance from chilled water insulation jacket.',
      respondedBy: 'Arch. Zafar Iqbal (EOR)',
      respondedDate: '2026-12-09',
    },
    {
      id: 'rfi-3',
      rfiNumber: 'RFI-003',
      subject: 'Shear Core SW-1 Link Beam Coupler Congestion at Level 2',
      specSection: '03 20 00 · Concrete Reinforcing',
      question:
        'Mechanical rebar couplers at Grid C-1.5 create congestion around the embedded 200mm MEP sleeve. Can we stagger couplers by 600mm vertically?',
      submittedBy: 'Bilal Qureshi',
      assignedTo: 'Potohar Structural Builders',
      subcontractorId: 'sub-1',
      submittedDate: '2026-12-08',
      dueDate: '2026-12-14',
      costImpact: 'TBD',
      scheduleImpact: 'Yes',
      status: 'Pending Response',
      officialResponse: '',
      respondedBy: '',
      respondedDate: '',
    },
    {
      id: 'rfi-4',
      rfiNumber: 'RFI-004',
      subject: 'Curtain Wall Mullion Anchor Embed Plate Offset at Grid A',
      specSection: '08 44 13 · Glazed Aluminum Curtain Walls',
      question:
        'Slab edge tolerance at Grid A-2 shows +18mm projection. Confirm shim stack detail for unitized mullion half-en channels.',
      submittedBy: 'Hamza Raza',
      assignedTo: 'Al-Noor Curtain Wall & Glazing',
      subcontractorId: 'sub-4',
      submittedDate: '2026-12-09',
      dueDate: '2026-12-18',
      costImpact: 'Yes',
      scheduleImpact: 'TBD',
      status: 'Open',
      officialResponse: '',
      respondedBy: '',
      respondedDate: '',
    },
    {
      id: 'rfi-5',
      rfiNumber: 'RFI-005',
      subject: 'Fire Pump Room Floor Drain Slope & Oil Separator Detail',
      specSection: '22 13 16 · Sanitary Waste & Vent',
      question: 'Confirm whether basement fire pump room requires dedicated oil/sediment interceptor prior to sump pit.',
      submittedBy: 'Noman Sheikh',
      assignedTo: 'Capital Fire & Plumbing Co.',
      subcontractorId: 'sub-5',
      submittedDate: '2026-11-22',
      dueDate: '2026-12-02',
      costImpact: 'None',
      scheduleImpact: 'None',
      status: 'Closed',
      officialResponse: 'Not required for clean fire pump test discharge. Connect directly to duplex sump basin per P-104.',
      respondedBy: 'MEP Consultant',
      respondedDate: '2026-11-29',
    },
  ],
  submittals: [
    {
      id: 'subm-1',
      submittalNumber: 'SUB-0330-01',
      title: '6000 PSI Self-Consolidating Concrete Mix Design',
      csiDivision: '03 · Concrete',
      manufacturer: 'Bestway ReadyMix',
      submittedBy: 'Potohar Structural Builders',
      reviewer: 'Tariq Mahmood, PE',
      submittedDate: '2026-11-10',
      dueDate: '2026-11-20',
      status: 'Approved',
      reviewNotes: '28-day cylinder break reports verified at 6,420 PSI avg.',
    },
    {
      id: 'subm-2',
      submittalNumber: 'SUB-2300-04',
      title: 'Centrifugal Chiller Plant & VFD Pump Package (2x 250 Ton)',
      csiDivision: '23 · HVAC',
      manufacturer: 'Trane Commercial',
      submittedBy: 'Indus MEP & HVAC Systems',
      reviewer: 'MEP EOR',
      submittedDate: '2026-12-02',
      dueDate: '2026-12-16',
      status: 'Pending',
      reviewNotes: 'Awaiting acoustic vibration isolator datasheet.',
    },
    {
      id: 'subm-3',
      submittalNumber: 'SUB-0844-02',
      title: 'Double-Glazed Low-E Curtain Wall Mockup & Thermal Break',
      csiDivision: '08 · Openings',
      manufacturer: 'AluK / Guardian Glass',
      submittedBy: 'Al-Noor Curtain Wall & Glazing',
      reviewer: 'Lead Architect',
      submittedDate: '2026-11-28',
      dueDate: '2026-12-12',
      status: 'Revise & Resubmit',
      reviewNotes: 'U-value calculation must reflect 24mm argon cavity per energy code.',
    },
    {
      id: 'subm-4',
      submittalNumber: 'SUB-2624-03',
      title: 'Main 2500A LV Switchboard & ATS Shop Drawings',
      csiDivision: '26 · Electrical',
      manufacturer: 'Siemens / Schneider',
      submittedBy: 'Khyber Power & Switchgear',
      reviewer: 'Electrical Consultant',
      submittedDate: '2026-11-25',
      dueDate: '2026-12-08',
      status: 'Approved as Noted',
      reviewNotes: 'Provide copper busbar tin-plating certificate prior to FAT.',
    },
  ],
  scheduleTasks: [
    {
      id: 'tsk-1',
      name: 'Basement & Foundation Waterproofing',
      phase: 'Substructure',
      startDate: '2026-11-18',
      durationDays: 14,
      subcontractor: 'Potohar Structural Builders',
      subcontractorId: 'sub-1',
      percentComplete: 100,
      delayed: false,
      delayReason: '',
    },
    {
      id: 'tsk-2',
      name: 'Ground Floor Slab & Shear Core SW-1 Pour',
      phase: 'Superstructure',
      startDate: '2026-12-01',
      durationDays: 12,
      subcontractor: 'Potohar Structural Builders',
      subcontractorId: 'sub-1',
      percentComplete: 85,
      delayed: false,
      delayReason: '',
    },
    {
      id: 'tsk-3',
      name: 'Level 2 Podium Formwork & Post-Tension Tendons',
      phase: 'Superstructure',
      startDate: '2026-12-10',
      durationDays: 14,
      subcontractor: 'Potohar Structural Builders',
      subcontractorId: 'sub-1',
      percentComplete: 35,
      delayed: true,
      delayReason: 'Pending RFI-003 link beam coupler response at Shear Core SW-1',
    },
    {
      id: 'tsk-4',
      name: 'Under-Slab Sanitary & Storm Drainage Rough-In',
      phase: 'Plumbing & Fire',
      startDate: '2026-12-06',
      durationDays: 10,
      subcontractor: 'Capital Fire & Plumbing Co.',
      subcontractorId: 'sub-5',
      percentComplete: 70,
      delayed: false,
      delayReason: '',
    },
    {
      id: 'tsk-5',
      name: 'Main LV Switchgear Room Sleeve & Tray Rough-In',
      phase: 'Electrical',
      startDate: '2026-12-13',
      durationDays: 9,
      subcontractor: 'Khyber Power & Switchgear',
      subcontractorId: 'sub-3',
      percentComplete: 20,
      delayed: false,
      delayReason: '',
    },
    {
      id: 'tsk-6',
      name: 'CHW Riser Brackets & Shaft B Ductwork Stubs',
      phase: 'MEP / HVAC',
      startDate: '2026-12-15',
      durationDays: 11,
      subcontractor: 'Indus MEP & HVAC Systems',
      subcontractorId: 'sub-2',
      percentComplete: 10,
      delayed: false,
      delayReason: '',
    },
    {
      id: 'tsk-7',
      name: 'Ground Floor Masonry & Fire-Rated Shaft Walls',
      phase: 'Masonry & Finishes',
      startDate: '2026-12-19',
      durationDays: 14,
      subcontractor: 'Safa Interior Finishes',
      subcontractorId: 'sub-6',
      percentComplete: 0,
      delayed: false,
      delayReason: '',
    },
    {
      id: 'tsk-8',
      name: 'Curtain Wall Embed Survey & Anchor Layout',
      phase: 'Facade & Glazing',
      startDate: '2026-12-22',
      durationDays: 8,
      subcontractor: 'Al-Noor Curtain Wall & Glazing',
      subcontractorId: 'sub-4',
      percentComplete: 0,
      delayed: true,
      delayReason: 'COI expired Nov 30 — mobilization on hold pending renewal',
    },
  ],
  dailyLogs: [
    {
      id: 'log-1',
      date: '2026-12-11',
      author: 'Kamran Siddiqui',
      weather: 'Clear',
      temperature: '16°C',
      manpower: [
        { id: 'mp-1', trade: 'Structural Concrete & Rebar', headcount: 24, hours: 9 },
        { id: 'mp-2', trade: 'Plumbing & Fire Protection', headcount: 8, hours: 8 },
        { id: 'mp-3', trade: 'Electrical Rough-In', headcount: 6, hours: 8 },
        { id: 'mp-4', trade: 'Site Labor & Safety', headcount: 10, hours: 9 },
      ],
      equipment: [
        { id: 'eq-1', name: 'Potain MC-85 Tower Crane', quantity: 1, hoursActive: 8.5, status: 'Active' },
        { id: 'eq-2', name: '42m Concrete Boom Pump', quantity: 1, hoursActive: 4, status: 'Standby' },
        { id: 'eq-3', name: '150 kVA Site Generator', quantity: 1, hoursActive: 9, status: 'Active' },
      ],
      deliveries: [
        {
          id: 'del-1',
          material: 'Grade 60 Deformed Rebar (#4 & #6)',
          supplier: 'Mughal Steel',
          quantity: '18.5 Metric Tons',
          ticketNumber: 'DC-88412',
          condition: 'Accepted',
        },
        {
          id: 'del-2',
          material: 'Schedule 40 Black Steel Sprinkler Pipe',
          supplier: 'IIL Pipes',
          quantity: '42 Lengths (6m)',
          ticketNumber: 'DC-88429',
          condition: 'Accepted',
        },
      ],
      siteNotes:
        'Completed Level 2 podium shoring towers between Grids A–C. Slump test on concrete cylinders passed (115mm).',
      delayNotes: '2-hour pause on SW-1 core rebar tying pending RFI-003 structural response.',
      photos: [],
    },
    {
      id: 'log-2',
      date: '2026-12-10',
      author: 'Kamran Siddiqui',
      weather: 'Partly Cloudy',
      temperature: '15°C',
      manpower: [
        { id: 'mp-5', trade: 'Structural Concrete & Rebar', headcount: 22, hours: 9 },
        { id: 'mp-6', trade: 'Plumbing & Fire Protection', headcount: 7, hours: 8 },
        { id: 'mp-7', trade: 'Site Labor & Safety', headcount: 9, hours: 9 },
      ],
      equipment: [
        { id: 'eq-4', name: 'Potain MC-85 Tower Crane', quantity: 1, hoursActive: 8, status: 'Active' },
        { id: 'eq-5', name: '150 kVA Site Generator', quantity: 1, hoursActive: 9, status: 'Active' },
      ],
      deliveries: [
        {
          id: 'del-3',
          material: 'Post-Tensioning Anchorages & Ducts',
          supplier: 'VSL Systems',
          quantity: '140 Units',
          ticketNumber: 'VSL-2041',
          condition: 'Accepted',
        },
      ],
      siteNotes: 'Basement drainage pressure test held 100 PSI for 2 hours with zero drops.',
      delayNotes: 'None.',
      photos: [],
    },
  ],
  costLedger: [
    {
      id: 'cl-1',
      csiCode: '01 00 00',
      description: 'General Conditions, Site Mobilization & Hoisting',
      originalBudget: 240000,
      committedCost: 228000,
      actualSpend: 145000,
    },
    {
      id: 'cl-2',
      csiCode: '03 30 00',
      description: 'Cast-in-Place Concrete, Rebar & Post-Tensioning',
      originalBudget: 920000,
      committedCost: 905000,
      actualSpend: 560000,
    },
    {
      id: 'cl-3',
      csiCode: '04 20 00',
      description: 'Unit Masonry & Fire-Rated Shaft Partitions',
      originalBudget: 165000,
      committedCost: 158000,
      actualSpend: 32000,
    },
    {
      id: 'cl-4',
      csiCode: '08 44 00',
      description: 'Curtain Wall, Glazing & Storefront Assemblies',
      originalBudget: 410000,
      committedCost: 410000,
      actualSpend: 82000,
    },
    {
      id: 'cl-5',
      csiCode: '09 00 00',
      description: 'Interior Finishes, Ceilings & Terrazzo Flooring',
      originalBudget: 215000,
      committedCost: 195000,
      actualSpend: 0,
    },
    {
      id: 'cl-6',
      csiCode: '21 13 00',
      description: 'Fire Suppression & Plumbing Systems',
      originalBudget: 265000,
      committedCost: 262000,
      actualSpend: 118000,
    },
    {
      id: 'cl-7',
      csiCode: '23 00 00',
      description: 'HVAC Chiller Plant, Ductwork & BMS Controls',
      originalBudget: 540000,
      committedCost: 528000,
      actualSpend: 165000,
    },
    {
      id: 'cl-8',
      csiCode: '26 00 00',
      description: 'Electrical Distribution, Switchgear & Backup Gen',
      originalBudget: 385000,
      committedCost: 379000,
      actualSpend: 142000,
    },
  ],
  changeOrders: [
    {
      id: 'co-1',
      coNumber: 'CO-001',
      title: 'Sub-Basement Sump Pit Waterproofing Membrane Upgrade',
      description: 'Upgraded crystalline waterproofing admixture due to elevated seasonal water table.',
      costImpact: 42500,
      scheduleImpactDays: 3,
      status: 'Approved',
      submittedDate: '2026-10-18',
    },
    {
      id: 'co-2',
      coNumber: 'CO-002',
      title: 'Dedicated 800kW Rooftop Generator Acoustic Enclosure',
      description: 'Client-requested acoustic attenuation package to meet F-10 noise ordinance.',
      costImpact: 68000,
      scheduleImpactDays: 0,
      status: 'Approved',
      submittedDate: '2026-11-24',
    },
    {
      id: 'co-3',
      coNumber: 'CO-003',
      title: 'Unitized Curtain Wall Slab Edge Extended Anchor Brackets',
      description: 'Additional custom galvanized knife plates per RFI-004 field survey.',
      costImpact: 19400,
      scheduleImpactDays: 4,
      status: 'Pending',
      submittedDate: '2026-12-10',
    },
  ],
  punchItems: [
    {
      id: 'p-1',
      itemNumber: 'PL-101',
      location: 'Ground Floor · Lift 01 Header',
      trade: 'Structural Concrete',
      description: 'Chip out honeycombed concrete pocket (14mm depth) and patch with non-shrink structural grout.',
      priority: 'High',
      assignee: 'Potohar Structural Builders',
      subcontractorId: 'sub-1',
      dueDate: '2026-12-18',
      status: 'Open',
      photos: [],
    },
    {
      id: 'p-2',
      itemNumber: 'PL-102',
      location: 'RM 106 · Main LV / MEP Room',
      trade: 'Electrical',
      description: 'Label main ground busbar and install missing copper bonding jumper to building steel.',
      priority: 'Critical',
      assignee: 'Khyber Power & Switchgear',
      subcontractorId: 'sub-3',
      dueDate: '2026-12-15',
      status: 'In Progress',
      photos: [],
    },
    {
      id: 'p-3',
      itemNumber: 'PL-103',
      location: 'Basement 1 · Fire Pump Room',
      trade: 'Plumbing & Fire',
      description: 'Tighten flange bolts on jockey pump suction spool and repaint scratched epoxy coating.',
      priority: 'Medium',
      assignee: 'Capital Fire & Plumbing Co.',
      subcontractorId: 'sub-5',
      dueDate: '2026-12-20',
      status: 'Ready for Inspection',
      photos: [],
    },
    {
      id: 'p-4',
      itemNumber: 'PL-104',
      location: 'Grid B-2 · Basement Slab',
      trade: 'MEP / HVAC',
      description: 'Cap open chilled water riser stubs with pressurized test gauges before overhead slab pour.',
      priority: 'High',
      assignee: 'Indus MEP & HVAC Systems',
      subcontractorId: 'sub-2',
      dueDate: '2026-12-14',
      status: 'Open',
      photos: [],
    },
    {
      id: 'p-5',
      itemNumber: 'PL-105',
      location: 'Retail Anchor A · South Wall',
      trade: 'Structural Concrete',
      description: 'Grind smooth form-tie fins along column C-2 prior to masonry tie-in.',
      priority: 'Low',
      assignee: 'Potohar Structural Builders',
      subcontractorId: 'sub-1',
      dueDate: '2026-12-08',
      status: 'Closed',
      photos: [],
    },
  ],
  toolboxTalks: [
    {
      id: 'tbt-1',
      date: '2026-12-11',
      topic: 'Leading Edge Fall Protection & Guardrail Inspection',
      presenter: 'Kamran Siddiqui',
      attendeesCount: 44,
      tradesPresent: 'Structural, MEP, Electrical, Labor',
      notes: 'Reviewed 100% tie-off policy above 1.8m and inspected harnesses for tag dates.',
    },
    {
      id: 'tbt-2',
      date: '2026-12-07',
      topic: 'Tower Crane Rigging Signals & Exclusion Zones',
      presenter: 'Bilal Qureshi',
      attendeesCount: 38,
      tradesPresent: 'Structural, Rigging Crew, Plumbing',
      notes: 'Designated two certified banksmen with high-vis vests and dedicated radio channel 4.',
    },
    {
      id: 'tbt-3',
      date: '2026-12-02',
      topic: 'Lockout / Tagout (LOTO) for Temporary Site Power',
      presenter: 'Usman Afridi',
      attendeesCount: 29,
      tradesPresent: 'Electrical, MEP, Labor',
      notes: 'Verified GFCI breakers on all level distribution boards.',
    },
  ],
  safetyRecords: [
    {
      id: 'saf-1',
      date: '2026-12-11',
      type: 'Hazard Observation',
      area: 'Ground Floor · Loading Dock Bay (Grid D-3)',
      inspector: 'Kamran Siddiqui',
      result: 'Action Required',
      findings: '2.4m section of perimeter guardrail removed for rebar offload; temporary barrier tape placed. Reinstall rigid pipe rail.',
      status: 'Open',
    },
    {
      id: 'saf-2',
      date: '2026-12-09',
      type: 'Routine Inspection',
      area: 'Level 2 Shoring & Deck Formwork',
      inspector: 'Tariq Mahmood, PE',
      result: 'Pass',
      findings: 'Base plates, cross-bracing, and U-head jacks plumb and pinned per formwork shop drawing.',
      status: 'Resolved',
    },
    {
      id: 'saf-3',
      date: '2026-12-05',
      type: 'Routine Inspection',
      area: 'Tower Crane Base & Material Hoist',
      inspector: 'HSE Officer',
      result: 'Pass',
      findings: 'Daily anemometer and load-moment limiter logs verified.',
      status: 'Resolved',
    },
    {
      id: 'saf-4',
      date: '2026-11-29',
      type: 'Near Miss',
      area: 'Basement Ramp Access',
      inspector: 'Kamran Siddiqui',
      result: 'Action Required',
      findings: 'Unsecured pallet of masonry blocks shifted slightly during forklift turn. Added wheel chocks and speed hump sign.',
      status: 'Resolved',
    },
  ],
};
