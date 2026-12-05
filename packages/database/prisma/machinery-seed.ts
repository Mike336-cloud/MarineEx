import {
  KnowledgeLearningLevel,
  KnowledgeReviewDecision,
  MachineryKnowledgeStatus,
  MachineryResourceType,
  MachinerySectionType,
  PrismaClient,
  ResourceSourceAuthority,
  TechnicalAssistanceStatus,
  VerificationStatus,
} from '@prisma/client';

interface MachinerySeedSpec {
  id: string;
  categoryCode: string;
  subcategory: string;
  name: string;
  slug: string;
  classification: string;
  typicalEnvironment: string;
  summary: string;
  status: MachineryKnowledgeStatus;
  missingFieldsNotes: string | null;
  applications: Array<{ industrySector: string; applicationTitle: string; description: string }>;
  components: Array<{
    name: string;
    subsystem: string;
    purpose: string;
    technicalNotes: string;
    diagramLabel: string;
  }>;
  skillSlugs: string[];
  trainingIds: string[];
  beginnerOverview?: string;
  intermediatePrinciples?: string;
  advancedAnalysis?: string;
  operationConcepts?: string;
  maintenancePrinciples?: string;
  faultsDiagnostics?: string;
  safetyLimitations?: string;
  skillsOverview?: string;
  references?: Array<{
    title: string;
    publisher: string;
    resourceType: MachineryResourceType;
    sourceAuthority: ResourceSourceAuthority;
    sourceUrl: string;
  }>;
}

export async function seedMachineryKnowledgeHub(
  prisma: PrismaClient,
  skillBySlug: Map<string, string>,
): Promise<void> {
  const adminId = 'seed-user-admin-1';
  const contributorId = 'seed-user-sp-1';

  // 1. Five Initial Machinery Categories
  const categoriesData = [
    {
      id: 'seed-mcat-a',
      code: 'A',
      name: 'Marine Propulsion and Engine Systems',
      slug: 'marine-propulsion-and-engine-systems',
      description:
        'Primary propulsion engines, auxiliary power units, turbocharging, fuel injection, and closed/raw cooling systems supporting vessel propulsion and onboard electrical generation.',
      displayOrder: 1,
    },
    {
      id: 'seed-mcat-b',
      code: 'B',
      name: 'Marine Auxiliary Machinery',
      slug: 'marine-auxiliary-machinery',
      description:
        'Essential shipboard and coastal facility support machinery including compressed air systems, refrigeration, centrifugal pumping, hydraulic power units, centrifugal separators, and boilers.',
      displayOrder: 2,
    },
    {
      id: 'seed-mcat-c',
      code: 'C',
      name: 'Deck and Cargo-Handling Machinery',
      slug: 'deck-and-cargo-handling-machinery',
      description:
        'Deck cranes, mooring winches, anchor windlasses, liquid cargo pumps, and certified shipboard lifting appliances used during berth, anchor, and cargo operations.',
      displayOrder: 3,
    },
    {
      id: 'seed-mcat-d',
      code: 'D',
      name: 'Marine Safety and Environmental Machinery',
      slug: 'marine-safety-and-environmental-machinery',
      description:
        'Environmental compliance and vessel safety systems including ballast water treatment, sewage treatment, incinerators, fire pumps, and steering gear.',
      displayOrder: 4,
    },
    {
      id: 'seed-mcat-e',
      code: 'E',
      name: 'Port and Shipyard Machinery',
      slug: 'port-and-shipyard-machinery',
      description:
        'Heavy shore cranes, slipway and dockyard hydraulic lifting systems, heavy forklifts, compressed-air stations, and marine engineering workshop equipment.',
      displayOrder: 5,
    },
  ];

  const catIdByCode = new Map<string, string>();
  for (const cat of categoriesData) {
    const rec = await prisma.machineryCategory.upsert({
      where: { code: cat.code },
      update: {
        name: cat.name,
        description: cat.description,
        displayOrder: cat.displayOrder,
        isActive: true,
      },
      create: cat,
    });
    catIdByCode.set(cat.code, rec.id);
  }

  // 2. All 27 Machinery Items across Categories A–E (no fabricated OEM models/URLs)
  const machinerySpecs: MachinerySeedSpec[] = [
    // CATEGORY A (6)
    {
      id: 'seed-mach-a1',
      categoryCode: 'A',
      subcategory: 'Primary Propulsion',
      name: 'Main Marine Diesel Engines',
      slug: 'main-marine-diesel-engines',
      classification: 'Compression-Ignition Reciprocating Propulsion Engine (2-Stroke / 4-Stroke)',
      typicalEnvironment: 'Vessel main engine room (ocean-going, coastal tugs, and harbour craft)',
      summary:
        'Primary prime mover converting chemical energy in marine diesel or heavy fuel oil into mechanical shaft power to drive ship propellers or controllable-pitch propulsion trains.',
      status: MachineryKnowledgeStatus.PUBLISHED,
      missingFieldsNotes:
        'Model-specific OEM manuals and rated MCR parameter tables should be attached per installed engine serial family before vessel-specific use.',
      applications: [
        {
          industrySector: 'Commercial Shipping & Harbour Tugs',
          applicationTitle: 'Direct & Geared Vessel Propulsion',
          description:
            'Delivers continuous propulsion torque via direct-coupled slow-speed shafting or reduction gearboxes for medium-speed engines.',
        },
        {
          industrySector: 'Coastal Support Craft',
          applicationTitle: 'Controllable Pitch Propeller Drive',
          description:
            'Supports harbour manoeuvring and towing operations with rapid thrust modulation.',
        },
      ],
      components: [
        {
          name: 'Cylinder Liner & Piston Assembly',
          subsystem: 'Combustion Chamber',
          purpose: 'Forms the sealed compression volume and transfers gas pressure via piston rings and connecting rod to the crankshaft.',
          technicalNotes: 'Subject to thermal and mechanical wear; condition monitored via liner temperature, blow-by, and scavenge space inspection.',
          diagramLabel: 'C1',
        },
        {
          name: 'Crankshaft & Main Bearings',
          subsystem: 'Power Transmission',
          purpose: 'Converts reciprocating piston motion into rotational shaft torque transmitted to the thrust block and propeller shaft.',
          technicalNotes: 'Protected by forced hydrodynamic lubrication and deflection checks during scheduled surveys.',
          diagramLabel: 'C2',
        },
        {
          name: 'Camshaft / Valve & Timing Gear',
          subsystem: 'Gas Exchange & Injection Timing',
          purpose: 'Coordinates exhaust valve actuation and mechanical or electronically timed fuel injection events.',
          technicalNotes: 'Modern electronically controlled engines replace mechanical camshafts with hydraulic/common-rail actuation.',
          diagramLabel: 'C3',
        },
        {
          name: 'Turbocharger & Charge Air Cooler',
          subsystem: 'Air Charging',
          purpose: 'Compresses intake air using exhaust gas energy and cools it to increase charge air density and combustion efficiency.',
          technicalNotes: 'Fouling on compressor or air cooler degrades scavenge air pressure and elevates exhaust temperatures.',
          diagramLabel: 'C4',
        },
      ],
      skillSlugs: [
        'marine-diesel-maintenance',
        'preventive-maintenance-planning',
        'auxiliary-boilers',
      ],
      trainingIds: ['seed-trn-1', 'seed-trn-2'],
      beginnerOverview:
        'A main marine diesel engine is the primary engine that moves a ship through the water. It compresses air inside cylinders until the air becomes hot, injects fuel so it ignites without spark plugs, and pushes pistons down to spin the crankshaft connected to the propeller.',
      intermediatePrinciples:
        'Operating on either a two-stroke crosshead cycle (typical for large slow-speed ocean propulsion) or a four-stroke trunk-piston cycle (common in harbour tugs and coastal vessels), the engine balances scavenging air flow, fuel atomisation, jacket cooling, and forced lubrication. Mean effective pressure, exhaust gas temperatures across cylinders, and turbocharger boost ratios serve as primary health indicators.',
      advancedAnalysis:
        'System-level analysis examines thermodynamic cycle balance (Pmax vs compression pressure), torsional vibration damping along the shaft line, NOx/SOx emissions compliance boundaries under MARPOL Annex VI, and coupled fault interactions between fuel injection timing, charge-air fouling, and bearing oil film integrity. Always verify OEM rated limits and governor curves directly against the maker shop-trial dossier.',
      operationConcepts:
        'General educational principles cover pre-start readiness checks (lube oil and cooling water circulation, turning gear disengagement, air starting receiver readiness, and fuel conditioning), controlled warm-up under load ramps, continuous watchkeeping observation of temperatures/pressures/alarms, and orderly cool-down prior to stopping. Specific starting sequences, interlock setpoints, and overspeed trip limits must come exclusively from the official manufacturer operating manual.',
      maintenancePrinciples:
        'Preventive maintenance focuses on cylinder condition monitoring, fuel injector testing, lube-oil spectroscopic/water-in-oil analysis, crankcase inspections, and scavenge/exhaust cleaning. Never invent running-hour overhaul intervals or torque values—follow the official OEM maintenance schedule and classification survey plan.',
      faultsDiagnostics:
        'Common educational diagnostic patterns include uneven cylinder exhaust temperatures (pointing toward fuel injection, compression ring blow-by, or exhaust valve leakage), elevated scavenge air temperature (cooler fouling), or lube-oil pressure drop (filter clogging or bearing wear). Never bypass overspeed trips, oil-mist detectors, or low-pressure shutdown interlocks; escalate suspected mechanical defects to qualified marine engineers.',
      safetyLimitations:
        'Major hazards include crankcase oil-mist explosions, high-pressure fuel spray fires, rotating shaft entanglement, hot exhaust surfaces, and high-decibel engine rooms. Hearing protection, flame-resistant workwear, hot-surface shielding, and strict lockout-tagout before turning-gear engagement are essential. Regulated under SOLAS Chapter II-1 and MARPOL Annex VI where applicable.',
      skillsOverview:
        'Requires marine diesel thermodynamics fundamentals, mechanical fitting, fuel/lube/cooling circuit literacy, alarm/instrumentation interpretation, and disciplined safety logkeeping.',
      references: [
        {
          title: 'IMO MARPOL Annex VI — Prevention of Air Pollution from Ships',
          publisher: 'International Maritime Organization (IMO)',
          resourceType: MachineryResourceType.STANDARD_REGULATORY,
          sourceAuthority: ResourceSourceAuthority.STANDARDS_BODY,
          sourceUrl: 'https://www.imo.org/en/OurWork/Environment/Pages/Air-Pollution.aspx',
        },
        {
          title: 'IMO SOLAS Chapter II-1 Machinery Installations Overview',
          publisher: 'International Maritime Organization (IMO)',
          resourceType: MachineryResourceType.STANDARD_REGULATORY,
          sourceAuthority: ResourceSourceAuthority.STANDARDS_BODY,
          sourceUrl: 'https://www.imo.org/en/About/Conventions/Pages/International-Convention-for-the-Safety-of-Life-at-Sea-(SOLAS),-1974.aspx',
        },
      ],
    },
    {
      id: 'seed-mach-a2',
      categoryCode: 'A',
      subcategory: 'Auxiliary Power',
      name: 'Auxiliary Engines',
      slug: 'auxiliary-engines',
      classification: '4-Stroke Medium/High-Speed Marine Diesel Engine',
      typicalEnvironment: 'Shipboard engine rooms, auxiliary machinery flats, and port power skids',
      summary:
        'Four-stroke diesel engines driving shipboard alternators, emergency pumps, or dedicated auxiliary mechanical loads independently of main propulsion.',
      status: MachineryKnowledgeStatus.PUBLISHED,
      missingFieldsNotes: 'Verified OEM model sheets pending per fleet installation.',
      applications: [
        {
          industrySector: 'Merchant & Support Vessels',
          applicationTitle: 'Auxiliary Prime Mover',
          description: 'Powers auxiliary pumps, hydraulic packs, and generator sets during port stays and sea passages.',
        },
      ],
      components: [
        {
          name: 'Governor & Speed Control Unit',
          subsystem: 'Speed Regulation',
          purpose: 'Maintains constant rotational speed under varying electrical or mechanical load.',
          technicalNotes: 'Isochronous or droop modes required for parallel operation.',
          diagramLabel: 'A1',
        },
        {
          name: 'Cylinder Head & Four-Stroke Valvetrain',
          subsystem: 'Gas Exchange',
          purpose: 'Controls intake and exhaust gas flow across the four-stroke cycle.',
          technicalNotes: 'Valve tappet clearances must follow OEM cold/hot specifications.',
          diagramLabel: 'A2',
        },
        {
          name: 'Attached Lube & Jacket Water Pumps',
          subsystem: 'Cooling & Lubrication',
          purpose: 'Circulates engine oil and fresh cooling water whenever the engine runs.',
          technicalNotes: 'Supported by pre-lubrication standby pumps on larger sets.',
          diagramLabel: 'A3',
        },
      ],
      skillSlugs: ['marine-diesel-maintenance', 'preventive-maintenance-planning'],
      trainingIds: ['seed-trn-1'],
      beginnerOverview:
        'Auxiliary engines are smaller diesel engines onboard a ship that power essential equipment like generators and pumps rather than turning the main propeller.',
      intermediatePrinciples:
        'Usually four-stroke turbocharged engines running at fixed synchronous speeds (such as 720–1800 rpm depending on alternator pole count and 50/60 Hz grid frequency), auxiliary engines rely on precise governor response to absorb sudden load steps without frequency collapse.',
      advancedAnalysis:
        'Reliability hinges on load-sharing stability, wet-stacking prevention during prolonged low-load operation, torsional coupling alignment, and lube-oil soot/alkalinity management across fuel-grade transitions.',
      references: [
        {
          title: 'IMO Maritime Safety & Machinery Conventions Overview',
          publisher: 'International Maritime Organization (IMO)',
          resourceType: MachineryResourceType.STANDARD_REGULATORY,
          sourceAuthority: ResourceSourceAuthority.STANDARDS_BODY,
          sourceUrl: 'https://www.imo.org/en/OurWork/Safety/Pages/default.aspx',
        },
      ],
    },
    {
      id: 'seed-mach-a3',
      categoryCode: 'A',
      subcategory: 'Electrical Power Generation',
      name: 'Marine Diesel Generators',
      slug: 'marine-diesel-generators',
      classification: 'Diesel-Driven Synchronous AC Alternator Set',
      typicalEnvironment: 'Engine room generator flats and emergency generator rooms',
      summary:
        'Integrated diesel prime mover and synchronous AC alternator generating shipboard electrical power for navigation, cargo gear, lighting, and engine-room auxiliaries.',
      status: MachineryKnowledgeStatus.PUBLISHED,
      missingFieldsNotes: 'OEM AVR and protection relay curves must be attached per installed unit.',
      applications: [
        {
          industrySector: 'Vessel Power Distribution',
          applicationTitle: 'Main & Emergency Electrical Generation',
          description: 'Supplies 400V/440V/690V marine switchboards under normal and emergency conditions.',
        },
      ],
      components: [
        {
          name: 'Brushless Synchronous Alternator',
          subsystem: 'Electrical Generation',
          purpose: 'Converts mechanical shaft rotation into regulated three-phase AC electrical power.',
          technicalNotes: 'Insulation resistance (megger) and winding temperature monitored regularly.',
          diagramLabel: 'G1',
        },
        {
          name: 'Automatic Voltage Regulator (AVR)',
          subsystem: 'Excitation Control',
          purpose: 'Adjusts rotor excitation current to hold terminal voltage stable during load transients.',
          technicalNotes: 'Includes reactive load droop compensation for parallel sets.',
          diagramLabel: 'G2',
        },
        {
          name: 'Main Circuit Breaker & Synchronising Relay',
          subsystem: 'Switchboard Interface',
          purpose: 'Connects generator to busbars only when voltage, frequency, and phase angle match.',
          technicalNotes: 'Protected against reverse power, overcurrent, and earth faults.',
          diagramLabel: 'G3',
        },
      ],
      skillSlugs: ['marine-diesel-maintenance', 'electrical-troubleshooting'],
      trainingIds: ['seed-trn-1'],
      beginnerOverview:
        'A marine diesel generator combines a diesel engine with an electrical alternator to create electricity for everything on board—from bridge radars to galley equipment.',
      intermediatePrinciples:
        'Active power (kW) sharing between parallel generators is governed by engine fuel rack / governor droop settings, while reactive power (kVAR) sharing is controlled by the AVR excitation loop. Synchronisation requires matching voltage, frequency, and phase sequence before breaker closure.',
      advancedAnalysis:
        'Transient voltage dip recovery under large motor DOL starts, harmonic distortion from VFD loads, reverse-power trip coordination, and emergency generator SOLAS independent-start compliance require coordinated mechanical-electrical diagnostics.',
    },
    {
      id: 'seed-mach-a4',
      categoryCode: 'A',
      subcategory: 'Air Charging',
      name: 'Turbochargers',
      slug: 'turbochargers',
      classification: 'Exhaust-Gas Driven Centrifugal Compressor & Turbine',
      typicalEnvironment: 'Mounted directly on main and auxiliary marine diesel engine exhaust manifolds',
      summary:
        'Exhaust-driven rotating turbomachine that compresses ambient air into engine cylinders, raising power density and thermal efficiency.',
      status: MachineryKnowledgeStatus.PUBLISHED,
      missingFieldsNotes: 'OEM rotor balancing and water-washing interval sheets required per model.',
      applications: [
        {
          industrySector: 'Marine Diesel Propulsion & Power',
          applicationTitle: 'Charge Air Boosting',
          description: 'Supplies dense scavenge air to 2-stroke and 4-stroke marine engines.',
        },
      ],
      components: [
        {
          name: 'Exhaust Gas Turbine Wheel & Nozzle Ring',
          subsystem: 'Hot Gas End',
          purpose: 'Extracts kinetic and thermal energy from engine exhaust gases to drive the rotor shaft.',
          technicalNotes: 'Vulnerable to vanadium/ash fouling or foreign-object blade damage.',
          diagramLabel: 'T1',
        },
        {
          name: 'Centrifugal Compressor Impeller & Diffuser',
          subsystem: 'Air Compression End',
          purpose: 'Accelerates and diffuses intake air to increase manifold boost pressure.',
          technicalNotes: 'Compressor fouling lowers boost pressure and pushes operating point toward surge.',
          diagramLabel: 'T2',
        },
        {
          name: 'Rotor Shaft & Bearing Housing',
          subsystem: 'Mechanical Support',
          purpose: 'Supports high-speed rotor rotation with precision hydrodynamic or rolling bearings.',
          technicalNotes: 'Requires clean oil supply and vibration/speed monitoring.',
          diagramLabel: 'T3',
        },
      ],
      skillSlugs: ['marine-diesel-maintenance', 'preventive-maintenance-planning'],
      trainingIds: ['seed-trn-1'],
      beginnerOverview:
        'A turbocharger uses hot exhaust gas leaving the engine to spin a turbine wheel, which turns an air compressor wheel on the same shaft to force more fresh air into the engine.',
      intermediatePrinciples:
        'Matching compressor mass-flow characteristics against engine swallowing capacity prevents compressor surge (backflow pulsation) and choke. Charge air cooling after compression further increases air density while keeping peak combustion temperatures controlled.',
      advancedAnalysis:
        'Diagnostic evaluation uses compressor map margin, turbine inlet/outlet temperature delta, air-filter differential pressure, and rotor vibration signatures to distinguish compressor fouling from turbine nozzle blockage or exhaust valve leakage.',
    },
    {
      id: 'seed-mach-a5',
      categoryCode: 'A',
      subcategory: 'Fuel Delivery',
      name: 'Fuel Injection Systems',
      slug: 'fuel-injection-systems',
      classification: 'High-Pressure Mechanical / Common-Rail Fuel Atomisation System',
      typicalEnvironment: 'Engine fuel gallery, cylinder heads, and fuel booster modules',
      summary:
        'High-pressure metering and atomisation system delivering accurately timed fuel sprays into engine combustion chambers.',
      status: MachineryKnowledgeStatus.UNDER_REVIEW,
      missingFieldsNotes:
        'Awaiting verification of generic common-rail vs jerk-pump educational diagrams and OEM safety notice citations prior to publication.',
      applications: [
        {
          industrySector: 'Marine Propulsion',
          applicationTitle: 'Combustion Fuel Atomisation',
          description: 'Controls start of injection, spray penetration, and fuel quantity per cycle.',
        },
      ],
      components: [
        {
          name: 'High-Pressure Fuel Pump / Rail',
          subsystem: 'Pressurisation',
          purpose: 'Generates controlled high fuel pressure for atomisation.',
          technicalNotes: 'Requires double-walled high-pressure piping per SOLAS fire safety rules.',
          diagramLabel: 'F1',
        },
        {
          name: 'Fuel Injector & Atomiser Nozzle',
          subsystem: 'Injection',
          purpose: 'Opens at calibrated pressure or electronic command to atomise fuel into fine droplets.',
          technicalNotes: 'Never test nozzles near exposed skin due to high-pressure injection hazard.',
          diagramLabel: 'F2',
        },
      ],
      skillSlugs: ['marine-diesel-maintenance'],
      trainingIds: ['seed-trn-1'],
    },
    {
      id: 'seed-mach-a6',
      categoryCode: 'A',
      subcategory: 'Thermal Management',
      name: 'Engine Cooling Systems',
      slug: 'engine-cooling-systems',
      classification: 'Central Fresh-Water / Sea-Water Heat Rejection System',
      typicalEnvironment: 'Main and auxiliary engine rooms with sea chests and plate heat exchangers',
      summary:
        'Dual-circuit thermal control system circulating treated fresh water through engine jackets and rejecting heat to seawater or keel coolers.',
      status: MachineryKnowledgeStatus.DRAFT,
      missingFieldsNotes:
        'Draft shell: needs complete Beginner/Intermediate/Advanced section authoring, cooling-water chemistry reference, and technical review.',
      applications: [
        {
          industrySector: 'Marine Machinery Spaces',
          applicationTitle: 'Jacket, Lube Oil & Charge Air Cooling',
          description: 'Maintains controlled engine operating temperatures across varying sea temperatures.',
        },
      ],
      components: [
        {
          name: 'Plate Heat Exchanger',
          subsystem: 'Heat Transfer',
          purpose: 'Transfers heat from closed fresh-water loop to raw seawater without mixing fluids.',
          technicalNotes: 'Requires periodic plate inspection for marine fouling and gasket integrity.',
          diagramLabel: 'EC1',
        },
      ],
      skillSlugs: ['marine-diesel-maintenance', 'preventive-maintenance-planning'],
      trainingIds: [],
    },

    // CATEGORY B (6)
    {
      id: 'seed-mach-b1',
      categoryCode: 'B',
      subcategory: 'Pneumatics & Starting Air',
      name: 'Air Compressors',
      slug: 'marine-air-compressors',
      classification: 'Multi-Stage Reciprocating / Screw Air Compressor',
      typicalEnvironment: 'Engine room air-start stations and control-air machinery flats',
      summary:
        'Compresses atmospheric air into high-pressure starting receivers and lower-pressure control/service air headers.',
      status: MachineryKnowledgeStatus.PUBLISHED,
      missingFieldsNotes: 'OEM pressure relief and intercooler specs depend on installed unit.',
      applications: [
        {
          industrySector: 'Engine Starting & Pneumatic Control',
          applicationTitle: 'Main & Auxiliary Starting Air Supply',
          description: 'Charges main air receivers used to turn over diesel engines and supply pneumatic valves.',
        },
      ],
      components: [
        {
          name: 'LP & HP Compression Cylinders with Concentric Valves',
          subsystem: 'Compression Stages',
          purpose: 'Stages compression ratio to limit discharge air temperature and improve volumetric efficiency.',
          technicalNotes: 'Valve carbon build-up leads to overheating and reduced delivery capacity.',
          diagramLabel: 'AC1',
        },
        {
          name: 'Intercooler, Aftercooler & Moisture Separators',
          subsystem: 'Air Conditioning',
          purpose: 'Removes heat of compression and condenses water/oil droplets before receiver storage.',
          technicalNotes: 'Regular draining prevents receiver corrosion and starting valve sticking.',
          diagramLabel: 'AC2',
        },
      ],
      skillSlugs: ['preventive-maintenance-planning', 'marine-diesel-maintenance'],
      trainingIds: ['seed-trn-2'],
      beginnerOverview:
        'Marine air compressors squeeze outside air into strong steel air bottles so that large diesel engines can be started using blasts of compressed air instead of small electric starter motors.',
      intermediatePrinciples:
        'Multi-stage compression with intercooling approximates isothermal compression, reducing work input and preventing dangerous cylinder discharge temperatures that could ignite oil mist.',
      advancedAnalysis:
        'Diagnostic indicators include inter-stage pressure shifts (indicating LP or HP valve leakage), relief-valve lifting, and oil carryover into starting air lines—a known ignition hazard if starting air check valves leak.',
    },
    {
      id: 'seed-mach-b2',
      categoryCode: 'B',
      subcategory: 'HVAC & Cold Chain',
      name: 'Refrigeration and Air-Conditioning Systems',
      slug: 'refrigeration-and-air-conditioning-systems',
      classification: 'Vapour-Compression Thermal Cycle Plant',
      typicalEnvironment: 'Provision stores, accommodation HVAC rooms, and reefer cargo spaces',
      summary:
        'Vapour-compression refrigeration systems preserving shipboard provisions, refrigerated cargo, and crew accommodation climate.',
      status: MachineryKnowledgeStatus.DRAFT,
      missingFieldsNotes:
        'Draft shell: requires verified refrigerant handling regulatory notes (MARPOL Annex VI ozone/F-gas) and technical review.',
      applications: [
        {
          industrySector: 'Shipboard Logistics & Accommodation',
          applicationTitle: 'Provision Cold Rooms & HVAC',
          description: 'Maintains controlled temperatures in meat/vegetable rooms and living spaces.',
        },
      ],
      components: [
        {
          name: 'Refrigerant Compressor & Condenser',
          subsystem: 'High-Pressure Side',
          purpose: 'Compresses refrigerant vapour and rejects heat to seawater or air.',
          technicalNotes: 'Requires certified refrigerant handling personnel.',
          diagramLabel: 'RF1',
        },
      ],
      skillSlugs: ['electrical-troubleshooting', 'preventive-maintenance-planning'],
      trainingIds: [],
    },
    {
      id: 'seed-mach-b3',
      categoryCode: 'B',
      subcategory: 'Fluid Handling',
      name: 'Centrifugal Pumps',
      slug: 'centrifugal-pumps',
      classification: 'Rotodynamic Impeller-Driven Fluid Pump',
      typicalEnvironment: 'Sea-water cooling, ballast, bilge, and fresh-water transfer stations',
      summary:
        'Rotodynamic pumps using rotating impellers inside a volute casing to impart kinetic and pressure energy to cooling water, ballast, and general service liquids.',
      status: MachineryKnowledgeStatus.PUBLISHED,
      missingFieldsNotes: 'NPSH and pump curve data must match OEM nameplate datasheets.',
      applications: [
        {
          industrySector: 'Marine & Industrial Fluid Transfer',
          applicationTitle: 'Seawater Cooling & Ballast Transfer',
          description: 'Provides high-flow, steady non-pulsating circulation through heat exchangers and piping headers.',
        },
      ],
      components: [
        {
          name: 'Impeller & Wear Rings',
          subsystem: 'Hydraulic Rotor',
          purpose: 'Accelerates fluid radially outward from suction eye to volute casing.',
          technicalNotes: 'Wear-ring clearance growth causes internal recirculation and flow loss.',
          diagramLabel: 'CP1',
        },
        {
          name: 'Mechanical Seal / Gland Packing & Shaft',
          subsystem: 'Sealing & Drive',
          purpose: 'Prevents fluid leakage along the rotating shaft while isolating bearings.',
          technicalNotes: 'Dry running rapidly damages mechanical seal faces.',
          diagramLabel: 'CP2',
        },
        {
          name: 'Volute Casing & Priming Vent',
          subsystem: 'Pressure Recovery',
          purpose: 'Converts high velocity fluid into static head pressure and vents entrapped air.',
          technicalNotes: 'Centrifugal pumps are not inherently self-priming without auxiliary priming.',
          diagramLabel: 'CP3',
        },
      ],
      skillSlugs: ['preventive-maintenance-planning', 'hull-inspection-support'],
      trainingIds: ['seed-trn-2'],
      beginnerOverview:
        'A centrifugal pump spins a curved wheel called an impeller inside a casing, flinging water outward to push it through cooling pipes and tanks on a ship.',
      intermediatePrinciples:
        'Total dynamic head must match system resistance curves while keeping Net Positive Suction Head Available (NPSHa) above the pump NPSHr to avoid cavitation—vapour bubble formation and violent collapse that erodes impellers.',
      advancedAnalysis:
        'System diagnostics apply affinity laws, cavitation noise/vibration spectrum checks, mechanical seal flush diagnostics, and suction strainer pressure-drop analysis.',
    },
    {
      id: 'seed-mach-b4',
      categoryCode: 'B',
      subcategory: 'Fluid Power',
      name: 'Hydraulic Power Units',
      slug: 'hydraulic-power-units',
      classification: 'Pressurised Hydraulic Reservoir, Pump & Valve Manifold Station',
      typicalEnvironment: 'Steering flats, crane pedestals, winch rooms, and shipyard bays',
      summary:
        'Centralised power packs converting electric or diesel prime-mover torque into pressurised hydraulic fluid flow for deck cranes, winches, ramps, and steering actuators.',
      status: MachineryKnowledgeStatus.PUBLISHED,
      missingFieldsNotes: 'OEM pressure relief settings and ISO cleanliness codes vary by system.',
      applications: [
        {
          industrySector: 'Deck Machinery & Shipyards',
          applicationTitle: 'Actuator & Winch Power Supply',
          description: 'Delivers high force density and smooth speed control to heavy marine actuators.',
        },
      ],
      components: [
        {
          name: 'Hydraulic Reservoir, Return Filters & Oil Cooler',
          subsystem: 'Fluid Conditioning',
          purpose: 'Stores hydraulic oil, dissipates heat, deaerates return flow, and traps particulate contaminants.',
          technicalNotes: 'Contaminated oil causes over 70% of proportional valve failures.',
          diagramLabel: 'HP1',
        },
        {
          name: 'Variable-Displacement Axial Piston / Gear Pump',
          subsystem: 'Power Generation',
          purpose: 'Delivers pressurised oil flow matched to actuator demand.',
          technicalNotes: 'Case drain flow monitoring indicates internal pump wear.',
          diagramLabel: 'HP2',
        },
        {
          name: 'Pressure Relief & Proportional Directional Valves',
          subsystem: 'Control & Overpressure Protection',
          purpose: 'Limits maximum circuit pressure and directs flow to cylinders or motors.',
          technicalNotes: 'Relief valves are primary safety devices and must never be locked or over-tightened.',
          diagramLabel: 'HP3',
        },
      ],
      skillSlugs: ['hydraulic-systems', 'preventive-maintenance-planning'],
      trainingIds: ['seed-trn-5'],
      beginnerOverview:
        'A Hydraulic Power Unit (HPU) uses a pump to push special oil under pressure through hoses and valves so cranes, winches, and steering systems can lift or move heavy loads smoothly.',
      intermediatePrinciples:
        'Applying Pascal’s law across closed actuators, HPUs regulate pressure via relief and load-sensing compensators while controlling actuator velocity through metered flow and thermal oil-viscosity management.',
      advancedAnalysis:
        'Fault isolation tracks case-drain leakage, proportional spool hysteresis, accumulator nitrogen pre-charge decay, and fluid cleanliness (ISO 4406 particle count) alongside high-pressure pinhole injection hazard controls.',
    },
    {
      id: 'seed-mach-b5',
      categoryCode: 'B',
      subcategory: 'Fuel & Lube Conditioning',
      name: 'Oil and Fuel Separators',
      slug: 'oil-and-fuel-separators',
      classification: 'High-Speed Disc-Stack Centrifugal Purifier / Clarifier',
      typicalEnvironment: 'Dedicated purifier rooms inside marine engine spaces',
      summary:
        'High-speed centrifugal separators removing water and solid abrasive particulates (such as catalytic fines) from marine fuels and lubricating oils.',
      status: MachineryKnowledgeStatus.UNDER_REVIEW,
      missingFieldsNotes:
        'Under review: requires gravity-disc sizing explanation check and OEM bowl inspection safety warnings.',
      applications: [
        {
          industrySector: 'Marine Fuel & Lube Conditioning',
          applicationTitle: 'Fuel Purification & Lube Oil Cleaning',
          description: 'Protects high-pressure fuel injectors and engine bearings from water and abrasive particles.',
        },
      ],
      components: [
        {
          name: 'Rotating Bowl & Disc Stack',
          subsystem: 'Centrifugal Separation',
          purpose: 'Generates high centrifugal g-forces across closely spaced conical discs to separate phases by density.',
          technicalNotes: 'Precision balanced assembly; bowl parts must never be interchanged across units.',
          diagramLabel: 'SP1',
        },
      ],
      skillSlugs: ['marine-diesel-maintenance', 'preventive-maintenance-planning'],
      trainingIds: ['seed-trn-1'],
    },
    {
      id: 'seed-mach-b6',
      categoryCode: 'B',
      subcategory: 'Steam & Heating',
      name: 'Marine Boilers',
      slug: 'marine-boilers',
      classification: 'Auxiliary Oil-Fired & Exhaust-Gas Economiser Steam Generator',
      typicalEnvironment: 'Engine room boiler flats and exhaust uptakes',
      summary:
        'Pressure vessels producing saturated steam or thermal heating fluid for heavy fuel heating, cargo tank heating, accommodation services, and freshwater generation.',
      status: MachineryKnowledgeStatus.PUBLISHED,
      missingFieldsNotes: 'Boiler water treatment limits and safety valve test records depend on vessel class.',
      applications: [
        {
          industrySector: 'Shipboard Thermal Services',
          applicationTitle: 'Auxiliary Steam & Fuel Heating',
          description: 'Supplies process steam for fuel heaters, calorifiers, and tank heating coils.',
        },
      ],
      components: [
        {
          name: 'Furnace, Burner & Flame Safeguard System',
          subsystem: 'Combustion & Safety',
          purpose: 'Atomises fuel and confirms flame presence with automatic purge and trip interlocks.',
          technicalNotes: 'Pre-purge and flame failure trips protect against furnace explosions.',
          diagramLabel: 'MB1',
        },
        {
          name: 'Gauge Glasses, Low-Water Alarms & Safety Valves',
          subsystem: 'Pressure & Water-Level Protection',
          purpose: 'Provides dual level indication and mechanical overpressure relief.',
          technicalNotes: 'Low-low water level shutdown must never be bypassed.',
          diagramLabel: 'MB2',
        },
      ],
      skillSlugs: ['auxiliary-boilers', 'safety-management-systems'],
      trainingIds: ['seed-trn-2'],
      beginnerOverview:
        'A marine boiler heats water inside a strong sealed pressure vessel to make steam for warming heavy fuel, heating water, and cleaning systems.',
      intermediatePrinciples:
        'Combining an oil-fired auxiliary boiler for port use with an exhaust-gas economiser at sea, the steam plant relies on feedwater chemical dosing (controlling oxygen, pH, and hardness) to prevent scale and tube corrosion.',
      advancedAnalysis:
        'Focuses on furnace purge-sequence safety integrity, thermal shock prevention during cold firing, blowdown chemistry control, and statutory safety valve accumulation testing.',
    },

    // CATEGORY C (5)
    {
      id: 'seed-mach-c1',
      categoryCode: 'C',
      subcategory: 'Shipboard Cranes',
      name: 'Hydraulic Deck Cranes',
      slug: 'hydraulic-deck-cranes',
      classification: 'Electro-Hydraulic Slewing & Luffing Deck Crane',
      typicalEnvironment: 'Weather decks of cargo vessels, offshore support vessels, and coastal barges',
      summary:
        'Self-contained electro-hydraulic slewing cranes performing hoisting, luffing, and slewing operations for ship-to-shore and deck cargo handling.',
      status: MachineryKnowledgeStatus.PUBLISHED,
      missingFieldsNotes: 'Safe Working Load (SWL) charts and wire-rope inspection certificates are unit-specific.',
      applications: [
        {
          industrySector: 'Cargo & Offshore Logistics',
          applicationTitle: 'Vessel Cargo & Stores Handling',
          description: 'Loads and discharges general cargo, spares, and provisions without shore crane dependency.',
        },
      ],
      components: [
        {
          name: 'Hoist, Luffing & Slewing Hydraulic Drives',
          subsystem: 'Motion Actuation',
          purpose: 'Provides controlled lifting, boom angle adjustment, and 360-degree slewing with fail-safe brakes.',
          technicalNotes: 'Spring-applied, hydraulically released brakes engage automatically on pressure loss.',
          diagramLabel: 'DC1',
        },
        {
          name: 'Load Moment & Limit Switch Safety System',
          subsystem: 'Safety Interlocks',
          purpose: 'Prevents overloading, hook over-hoisting, and boom over-luffing.',
          technicalNotes: 'Bypassing crane limit switches is strictly prohibited during cargo work.',
          diagramLabel: 'DC2',
        },
      ],
      skillSlugs: ['hydraulic-systems', 'safety-management-systems'],
      trainingIds: ['seed-trn-5', 'seed-trn-2'],
      beginnerOverview:
        'A hydraulic deck crane sits on a ship’s deck and uses pressurised hydraulic oil to lift, lower, and swing cargo onto or off the vessel.',
      intermediatePrinciples:
        'Integrating an enclosed pedestal HPU, counterbalance load-holding valves, and multi-function joysticks, deck cranes regulate lowering speeds safely even under full rated load.',
      advancedAnalysis:
        'Critical engineering reviews cover slew-bearing rocking-test clearance, counterbalance valve pilot stability, wire-rope fatigue discard criteria, and dynamic amplification factors when operating in coastal swell.',
      references: [
        {
          title: 'ILO / IMO Safe Cargo Handling & Lifting Appliance Principles Overview',
          publisher: 'International Maritime Organization (IMO)',
          resourceType: MachineryResourceType.STANDARD_REGULATORY,
          sourceAuthority: ResourceSourceAuthority.STANDARDS_BODY,
          sourceUrl: 'https://www.imo.org/en/OurWork/Safety/Pages/Cargoes-default.aspx',
        },
      ],
    },
    {
      id: 'seed-mach-c2',
      categoryCode: 'C',
      subcategory: 'Berthing & Station Keeping',
      name: 'Mooring Winches',
      slug: 'mooring-winches',
      classification: 'Hydraulic / Electric Drum & Warping End Mooring Winch',
      typicalEnvironment: 'Forecastle and poop mooring decks exposed to marine weather',
      summary:
        'High-torque winches managing synthetic or wire mooring lines to haul and hold a vessel safely alongside berths and terminals.',
      status: MachineryKnowledgeStatus.PUBLISHED,
      missingFieldsNotes: 'Brake holding capacity (BHC) test certificates must reference vessel mooring plan.',
      applications: [
        {
          industrySector: 'Port & Terminal Berthing',
          applicationTitle: 'Alongside Mooring Tension Control',
          description: 'Heaves mooring lines during berthing and secures lines via band brakes.',
        },
      ],
      components: [
        {
          name: 'Split Drum, Clutch & Band Brake',
          subsystem: 'Line Retention',
          purpose: 'Separates storage turns from working tension turns and holds static mooring loads on the brake.',
          technicalNotes: 'Brake lining condition and drum split-flange wear require periodic checks.',
          diagramLabel: 'MW1',
        },
      ],
      skillSlugs: ['hydraulic-systems', 'port-operations'],
      trainingIds: ['seed-trn-5'],
      beginnerOverview:
        'Mooring winches pull in and hold the thick ropes that tie a ship safely to the quay wall.',
      intermediatePrinciples:
        'Properly rigged split-drum winches keep only a single layer on the tension drum while band brakes—not the drive motor—carry static berth loads up to a calibrated slip threshold below line Minimum Breaking Load (MBL).',
      advancedAnalysis:
        'Evaluates snap-back zone hazards, brake-rendering test calibration (typically 60% of line MBL under industry guidelines), and hydraulic motor relief protection.',
    },
    {
      id: 'seed-mach-c3',
      categoryCode: 'C',
      subcategory: 'Anchoring',
      name: 'Windlasses',
      slug: 'windlasses',
      classification: 'Heavy-Duty Anchor Chain Gypsy & Brake Machine',
      typicalEnvironment: 'Forecastle deck above chain lockers',
      summary:
        'Specialised deck machinery fitted with toothed chain gypsies, clutches, and screw brakes to lower, hold, and heave heavy stud-link anchor cables.',
      status: MachineryKnowledgeStatus.UNDER_REVIEW,
      missingFieldsNotes: 'Awaiting technical review of chain stopper and bitter-end safety sections.',
      applications: [
        {
          industrySector: 'Vessel Anchoring',
          applicationTitle: 'Anchor Deployment & Recovery',
          description: 'Controls anchor payout speed and recovers anchor plus chain.',
        },
      ],
      components: [
        {
          name: 'Chain Gypsy (Wildcat) & Dog Clutch',
          subsystem: 'Chain Engagement',
          purpose: 'Engages stud-link chain links positively during heaving or disconnects drum for controlled drop.',
          technicalNotes: 'Chain stopper takes static anchor holding load at sea.',
          diagramLabel: 'WL1',
        },
      ],
      skillSlugs: ['hydraulic-systems', 'port-operations'],
      trainingIds: ['seed-trn-5'],
    },
    {
      id: 'seed-mach-c4',
      categoryCode: 'C',
      subcategory: 'Liquid Cargo',
      name: 'Cargo Pumps',
      slug: 'cargo-pumps',
      classification: 'Deepwell / Centrifugal / Positive-Displacement Marine Cargo Pump',
      typicalEnvironment: 'Tanker pump rooms and submerged cargo tank wells',
      summary:
        'Specialised pumps transferring bulk liquid cargoes (fuels, chemicals, edible oils) between shipboard tanks and shore manifolds.',
      status: MachineryKnowledgeStatus.DRAFT,
      missingFieldsNotes:
        'Draft shell: requires hazardous-zone ATEX/gas-detection and stripping system verification notes.',
      applications: [
        {
          industrySector: 'Liquid Bulk Shipping',
          applicationTitle: 'Tanker Discharge & Stripping',
          description: 'Discharges bulk liquid cargo while preventing tank overpressure or dry-running.',
        },
      ],
      components: [
        {
          name: 'Pump Impeller & Bulkhead Shaft Seal',
          subsystem: 'Cargo Containment',
          purpose: 'Transfers cargo while isolating pump-room drives from cargo spaces.',
          technicalNotes: 'Seal temperature monitoring is safety-critical in pump rooms.',
          diagramLabel: 'CG1',
        },
      ],
      skillSlugs: ['hydraulic-systems', 'safety-management-systems'],
      trainingIds: [],
    },
    {
      id: 'seed-mach-c5',
      categoryCode: 'C',
      subcategory: 'Rigging & Hoisting',
      name: 'Shipboard Lifting Equipment',
      slug: 'shipboard-lifting-equipment',
      classification: 'Engine Room Overhead Cranes, Monorails, Chain Blocks & Loose Gear',
      typicalEnvironment: 'Machinery spaces, provision davits, and deck stores',
      summary:
        'Overhead engine-room cranes, monorail hoists, chain blocks, shackles, and slings used for piston/liner overhauls and stores lifting.',
      status: MachineryKnowledgeStatus.DRAFT,
      missingFieldsNotes: 'Draft shell: needs LOLER/register-of-lifting-gear documentation guidance.',
      applications: [
        {
          industrySector: 'Shipboard Maintenance',
          applicationTitle: 'Component Overhaul Lifting',
          description: 'Lifts cylinder heads, pistons, and heavy spares safely inside engine rooms.',
        },
      ],
      components: [
        {
          name: 'Overhead Bridge Hoist & Load Limiter',
          subsystem: 'Lifting Gear',
          purpose: 'Supports vertical hoisting along engine-room overhead rails.',
          technicalNotes: 'Requires periodic proof load testing and SWL marking.',
          diagramLabel: 'SL1',
        },
      ],
      skillSlugs: ['preventive-maintenance-planning', 'safety-management-systems'],
      trainingIds: ['seed-trn-2'],
    },

    // CATEGORY D (5)
    {
      id: 'seed-mach-d1',
      categoryCode: 'D',
      subcategory: 'Environmental Compliance',
      name: 'Ballast Water Treatment Systems',
      slug: 'ballast-water-treatment-systems',
      classification: 'Filtration + UV / Electro-Chlorination Ballast Treatment Plant',
      typicalEnvironment: 'Ballast pump rooms and machinery flats',
      summary:
        'Automated treatment plant removing or neutralising aquatic organisms from ships’ ballast water during uptake and/or discharge to comply with the IMO BWM Convention.',
      status: MachineryKnowledgeStatus.PUBLISHED,
      missingFieldsNotes: 'Type-approval operating limits (UV intensity / TRO) are strictly system-specific.',
      applications: [
        {
          industrySector: 'International & Coastal Shipping',
          applicationTitle: 'D-2 Ballast Compliance',
          description: 'Treats ballast uptake and discharge water to prevent invasive species transfer.',
        },
      ],
      components: [
        {
          name: 'Automatic Backflush Screen Filter',
          subsystem: 'Mechanical Filtration',
          purpose: 'Removes larger organisms and suspended sediment prior to disinfection.',
          technicalNotes: 'High differential pressure triggers automatic backflush cycles.',
          diagramLabel: 'BW1',
        },
        {
          name: 'UV Reactor / Electro-Chlorination Cell & Sensors',
          subsystem: 'Disinfection & Monitoring',
          purpose: 'Inactivates remaining organisms and logs compliance parameters automatically.',
          technicalNotes: 'Sensors and bypass valve logs are inspected during Port State Control.',
          diagramLabel: 'BW2',
        },
      ],
      skillSlugs: ['safety-management-systems', 'electrical-troubleshooting'],
      trainingIds: ['seed-trn-2'],
      beginnerOverview:
        'A Ballast Water Treatment System cleans the seawater a ship takes on for balance so harmful marine organisms are not carried from one port to another.',
      intermediatePrinciples:
        'Typically combining 20–50 micron mechanical filtration with either UV irradiation or electro-chlorination (plus neutralisation at discharge), the system records flow rate, UV transmittance or oxidant levels into a tamper-evident compliance log.',
      advancedAnalysis:
        'Troubleshooting addresses low UV transmittance in turbid harbour waters (such as estuary ports), quartz-sleeve scaling, differential pressure valve jams, and IMO BWM Code contingency logging.',
      references: [
        {
          title: 'IMO Ballast Water Management Convention Overview',
          publisher: 'International Maritime Organization (IMO)',
          resourceType: MachineryResourceType.STANDARD_REGULATORY,
          sourceAuthority: ResourceSourceAuthority.STANDARDS_BODY,
          sourceUrl: 'https://www.imo.org/en/OurWork/Environment/Pages/BallastWaterManagement.aspx',
        },
      ],
    },
    {
      id: 'seed-mach-d2',
      categoryCode: 'D',
      subcategory: 'Environmental Compliance',
      name: 'Sewage Treatment Plants',
      slug: 'sewage-treatment-plants',
      classification: 'Biological / Membrane Bioreactor Marine Wastewater Plant',
      typicalEnvironment: 'Lower engine room environmental spaces',
      summary:
        'Aerobic biological or physicochemical treatment plants processing black water prior to permitted marine discharge under MARPOL Annex IV.',
      status: MachineryKnowledgeStatus.DRAFT,
      missingFieldsNotes: 'Draft shell: requires MARPOL Annex IV discharge zone rules and H2S enclosed-space safety notes.',
      applications: [
        {
          industrySector: 'Shipboard Sanitation',
          applicationTitle: 'Black Water Treatment',
          description: 'Breaks down organic waste and disinfects effluent.',
        },
      ],
      components: [
        {
          name: 'Aeration & Settling Chambers',
          subsystem: 'Biological Treatment',
          purpose: 'Supports aerobic bacteria to digest sewage solids cleanly.',
          technicalNotes: 'Avoid harsh chemical cleaners that kill active biomass.',
          diagramLabel: 'ST1',
        },
      ],
      skillSlugs: ['safety-management-systems'],
      trainingIds: [],
    },
    {
      id: 'seed-mach-d3',
      categoryCode: 'D',
      subcategory: 'Waste Management',
      name: 'Marine Incinerators',
      slug: 'marine-incinerators',
      classification: 'Dual-Chamber High-Temperature Solid & Sludge Waste Incinerator',
      typicalEnvironment: 'Dedicated engine-room casing / incinerator compartment',
      summary:
        'Controlled combustion units reducing permitted shipboard solid waste and waste oil sludge to sterile ash under MARPOL Annex V and VI rules.',
      status: MachineryKnowledgeStatus.DRAFT,
      missingFieldsNotes: 'Draft shell: needs MARPOL Annex V prohibited-material lists and refractory/interlock notes.',
      applications: [
        {
          industrySector: 'Shipboard Waste Reduction',
          applicationTitle: 'Sludge & Permitted Solid Waste Disposal',
          description: 'Incinerates sludge oil and dry waste outside restricted coastal zones.',
        },
      ],
      components: [
        {
          name: 'Primary & Secondary Combustion Chambers',
          subsystem: 'Thermal Destruction',
          purpose: 'Ensures complete gas burnout above regulated temperature thresholds.',
          technicalNotes: 'Loading door interlocks prevent opening during firing.',
          diagramLabel: 'IN1',
        },
      ],
      skillSlugs: ['safety-management-systems', 'auxiliary-boilers'],
      trainingIds: [],
    },
    {
      id: 'seed-mach-d4',
      categoryCode: 'D',
      subcategory: 'Fire Safety',
      name: 'Fire Pumps and Firefighting Systems',
      slug: 'fire-pumps-and-firefighting-systems',
      classification: 'Main & Independent Emergency Fire Pumps, Hydrant Mains & Fixed Suppression',
      typicalEnvironment: 'Engine rooms, independent emergency pump spaces, and weather deck fire mains',
      summary:
        'Dedicated firewater pumping and fixed extinguishing networks engineered to deliver immediate water pressure or suppression media during shipboard or port fire emergencies.',
      status: MachineryKnowledgeStatus.PUBLISHED,
      missingFieldsNotes: 'Hydraulic capacity and statutory drill intervals follow SOLAS and flag-state schedules.',
      applications: [
        {
          industrySector: 'Shipboard & Terminal Safety',
          applicationTitle: 'Fire Main Pressurisation & Suppression',
          description: 'Supplies fire hydrants, sprinkler systems, and foam monitors.',
        },
      ],
      components: [
        {
          name: 'Emergency Fire Pump (Independent Prime Mover)',
          subsystem: 'Redundant Pumping',
          purpose: 'Operates independently from main engine-room power in case of machinery space fire.',
          technicalNotes: 'Located outside the main machinery space with dedicated sea suction.',
          diagramLabel: 'FP1',
        },
        {
          name: 'Fire Main, Isolating Valves & Hydrant Stations',
          subsystem: 'Distribution Network',
          purpose: 'Routes pressurised seawater across all vessel zones with sectional isolation.',
          technicalNotes: 'Pressure gauges and relief valves prevent hose-burst overpressure.',
          diagramLabel: 'FP2',
        },
      ],
      skillSlugs: ['stcw-basic-safety', 'safety-management-systems'],
      trainingIds: ['seed-trn-2'],
      beginnerOverview:
        'Marine fire pumps pull seawater from outside the ship and push it at high pressure to fire hoses and sprinklers across every deck. Ships also have a separate emergency fire pump outside the main engine room.',
      intermediatePrinciples:
        'SOLAS requires redundant pumping capacity so a single machinery-space fire cannot disable the entire fire main. Emergency pumps require reliable priming systems and independent diesel or emergency-bus power.',
      advancedAnalysis:
        'Inspection priorities include suction priming vacuum integrity, isolating-valve seating, relief-valve calibration, and integration with fixed water-mist or foam proportioning systems.',
      references: [
        {
          title: 'IMO Fire Safety Systems (FSS) & SOLAS Chapter II-2 Overview',
          publisher: 'International Maritime Organization (IMO)',
          resourceType: MachineryResourceType.STANDARD_REGULATORY,
          sourceAuthority: ResourceSourceAuthority.STANDARDS_BODY,
          sourceUrl: 'https://www.imo.org/en/OurWork/Safety/Pages/FireProtection-default.aspx',
        },
      ],
    },
    {
      id: 'seed-mach-d5',
      categoryCode: 'D',
      subcategory: 'Manoeuvring & Control',
      name: 'Steering Gear Systems',
      slug: 'steering-gear-systems',
      classification: 'Electro-Hydraulic Ram / Rotary-Vane Rudder Actuator System',
      typicalEnvironment: 'Dedicated aft steering gear compartment',
      summary:
        'Redundant electro-hydraulic actuation machinery turning the vessel’s rudder(s) in response to bridge helm and autopilot commands.',
      status: MachineryKnowledgeStatus.PUBLISHED,
      missingFieldsNotes: 'Rudder angle limits and relief settings follow SOLAS/class drawings per vessel.',
      applications: [
        {
          industrySector: 'Vessel Navigation & Manoeuvring',
          applicationTitle: 'Primary & Emergency Rudder Control',
          description: 'Maintains directional control during ocean transit and tight harbour turns.',
        },
      ],
      components: [
        {
          name: 'Dual Power Packs & Hydraulic Cylinders / Rotary Vane',
          subsystem: 'Redundant Actuation',
          purpose: 'Provides duplicated hydraulic power units capable of independent rudder movement.',
          technicalNotes: 'SOLAS mandates emergency steering changeover and local communication.',
          diagramLabel: 'SG1',
        },
        {
          name: 'Telemotor / Feedback Transmitter & Hunting Gear',
          subsystem: 'Closed-Loop Feedback',
          purpose: 'Compares ordered rudder angle with actual rudder position and stops motion when aligned.',
          technicalNotes: 'Feedback link looseness causes rudder hunting and erratic course keeping.',
          diagramLabel: 'SG2',
        },
      ],
      skillSlugs: ['hydraulic-systems', 'navigation-systems', 'safety-management-systems'],
      trainingIds: ['seed-trn-5', 'seed-trn-3'],
      beginnerOverview:
        'Steering gear is the hydraulic machinery at the back of a ship that turns the rudder left or right when the captain or autopilot steers on the bridge.',
      intermediatePrinciples:
        'Designed with dual independent hydraulic power packs, automatic reservoir low-level isolation (to preserve at least half the system on a leak), and direct rudder-feedback telemetry, steering gear guarantees manoeuvrability under single-failure conditions.',
      advancedAnalysis:
        'Technical checks cover 35°-to-30° hard-over timing tests, relief-valve pressure symmetry, proportional solenoid drift, and emergency local-control changeover procedures under SOLAS Chapter II-1 Reg. 29.',
    },

    // CATEGORY E (5)
    {
      id: 'seed-mach-e1',
      categoryCode: 'E',
      subcategory: 'Quay & Dry-Dock Lifting',
      name: 'Shipyard Cranes',
      slug: 'shipyard-cranes',
      classification: 'Rail-Mounted Portal / Gantry / Tower Shipyard Crane',
      typicalEnvironment: 'Dry-dock walls, slipway aprons, and ship-repair quays',
      summary:
        'Heavy shore-based lifting cranes spanning dry-docks and repair berths to hoist hull plates, propellers, rudders, and machinery modules.',
      status: MachineryKnowledgeStatus.PUBLISHED,
      missingFieldsNotes: 'Rail span, wind cut-off limits, and load charts are crane-specific.',
      applications: [
        {
          industrySector: 'Shipyards & Dry-Docks',
          applicationTitle: 'Hull Block & Heavy Machinery Hoisting',
          description: 'Supports ship refits, propeller removal, and dry-dock structural assembly.',
        },
      ],
      components: [
        {
          name: 'Gantry Travel Bogies & Storm Rail Clamps',
          subsystem: 'Rail Mobility & Wind Restraint',
          purpose: 'Moves crane smoothly along quay rails and locks it against coastal gusts when parked.',
          technicalNotes: 'Anemometer wind alarms govern safe operating shutdown.',
          diagramLabel: 'YC1',
        },
        {
          name: 'Hoist Drum, Dual Brakes & Anti-Collision / Load Cells',
          subsystem: 'Hoisting & Safety',
          purpose: 'Hoists heavy vessel components with real-time load-moment protection.',
          technicalNotes: 'Requires statutory annual thorough examination by competent inspectors.',
          diagramLabel: 'YC2',
        },
      ],
      skillSlugs: ['hydraulic-systems', 'electrical-troubleshooting', 'safety-management-systems'],
      trainingIds: ['seed-trn-2', 'seed-trn-5'],
      beginnerOverview:
        'Shipyard cranes are tall cranes on dockside rails that lift heavy propellers, steel plates, and engines onto or off ships in dry-dock.',
      intermediatePrinciples:
        'Combining VFD electric hoists or electro-hydraulic drives with slew rings, load cells, and anemometer wind interlocks, shipyard cranes balance outreach radius against Safe Working Load.',
      advancedAnalysis:
        'Maintenance engineering focuses on rail alignment tolerances, wire-rope magnetic/visual NDT, VFD regenerative braking resistors, and storm-lock mechanical integrity.',
    },
    {
      id: 'seed-mach-e2',
      categoryCode: 'E',
      subcategory: 'Slipway & Jacking',
      name: 'Hydraulic Lifting Systems',
      slug: 'hydraulic-lifting-systems',
      classification: 'Synchronised Hydraulic Winches, Strand Jacks & Syncrolift Platforms',
      typicalEnvironment: 'Ship-repair slipways, shiplifts, and heavy-lift yards',
      summary:
        'Multi-point hydraulic jacking and slipway haul-out systems used to lift, level, and transfer vessels safely ashore for hull inspection and repair.',
      status: MachineryKnowledgeStatus.UNDER_REVIEW,
      missingFieldsNotes: 'Under review: needs load-synchronisation fault tolerance notes.',
      applications: [
        {
          industrySector: 'Ship Repair Yards',
          applicationTitle: 'Vessel Haul-Out & Blocking',
          description: 'Synchronises lifting points so vessel hull stresses remain balanced.',
        },
      ],
      components: [
        {
          name: 'Synchronised Lifting Cylinders & Load Cells',
          subsystem: 'Load Balancing',
          purpose: 'Maintains equal elevation and monitors reaction load across lifting points.',
          technicalNotes: 'Load imbalance alarms prevent hull torsion.',
          diagramLabel: 'HL1',
        },
      ],
      skillSlugs: ['hydraulic-systems', 'hull-inspection-support'],
      trainingIds: ['seed-trn-5'],
    },
    {
      id: 'seed-mach-e3',
      categoryCode: 'E',
      subcategory: 'Terminal Material Handling',
      name: 'Forklifts and Heavy Lifting Equipment',
      slug: 'forklifts-and-heavy-lifting-equipment',
      classification: 'Counterbalance Industrial Forklifts, Reach Stackers & Telehandlers',
      typicalEnvironment: 'Port container yards, bonded warehouses, and shipyard laydown areas',
      summary:
        'Mobile wheeled lifting machinery moving palletised marine stores, engine crates, and containerised cargo across port terminals and yards.',
      status: MachineryKnowledgeStatus.PUBLISHED,
      missingFieldsNotes: 'Rated load-center charts are specific to mast/attachment configuration.',
      applications: [
        {
          industrySector: 'Port & Yard Logistics',
          applicationTitle: 'Warehouse & Quay Cargo Transfer',
          description: 'Moves palletised spares, drums, and containerised supplies safely.',
        },
      ],
      components: [
        {
          name: 'Hydraulic Mast, Lift Chains & Tilt Cylinders',
          subsystem: 'Load Handling',
          purpose: 'Elevates and tilts forks safely within the stability triangle.',
          technicalNotes: 'Lift-chain elongation gauges detect chain wear early.',
          diagramLabel: 'FL1',
        },
      ],
      skillSlugs: ['cargo-logistics', 'hydraulic-systems', 'port-operations'],
      trainingIds: ['seed-trn-6'],
      beginnerOverview:
        'Port forklifts and heavy lifters use front forks and hydraulic masts to pick up, stack, and move heavy crates and spares around docks and warehouses.',
      intermediatePrinciples:
        'Safe lifting depends on the stability triangle and load-center rating: shifting a load forward along the forks decreases safe capacity rapidly.',
      advancedAnalysis:
        'Yard fleet continuity monitors mast chain wear, hydraulic cylinder drift, steering axle kingpins, and pedestrian separation controls.',
    },
    {
      id: 'seed-mach-e4',
      categoryCode: 'E',
      subcategory: 'Yard Compressed Air',
      name: 'Dockyard Compressors',
      slug: 'dockyard-compressors',
      classification: 'Stationary & Portable Rotary-Screw Industrial Air Compressors',
      typicalEnvironment: 'Dry-dock aprons, grit-blasting bays, and repair workshops',
      summary:
        'High-volume rotary screw or multi-stage industrial compressors supplying dry compressed air for abrasive hull blasting, pneumatic grinders, and spray painting.',
      status: MachineryKnowledgeStatus.DRAFT,
      missingFieldsNotes: 'Draft shell: needs breathing-air filtration separation warnings (never use industrial air lines for breathing apparatus without dedicated purification).',
      applications: [
        {
          industrySector: 'Dry-Dock Surface Prep',
          applicationTitle: 'Blasting & Pneumatic Tool Supply',
          description: 'Powers dockyard grit-blasting pots and pneumatic scaling tools.',
        },
      ],
      components: [
        {
          name: 'Rotary Screw Airend & Oil Separator',
          subsystem: 'Air Compression',
          purpose: 'Delivers continuous high-CFM compressed air with minimal pulsation.',
          technicalNotes: 'Requires clean inlet filtration in dusty blasting yards.',
          diagramLabel: 'DK1',
        },
      ],
      skillSlugs: ['preventive-maintenance-planning'],
      trainingIds: [],
    },
    {
      id: 'seed-mach-e5',
      categoryCode: 'E',
      subcategory: 'Fabrication & Machining',
      name: 'Marine Workshop Equipment',
      slug: 'marine-workshop-equipment',
      classification: 'Centre Lathes, Milling Machines, Radial Drills, Hydraulic Presses & Welding Sets',
      typicalEnvironment: 'Shore marine repair workshops and vessel machine shops',
      summary:
        'Precision machining and metal-fabrication tools used to machine shaft sleeves, reface valve seats, press bearings, and fabricate non-structural brackets.',
      status: MachineryKnowledgeStatus.DRAFT,
      missingFieldsNotes: 'Draft shell: requires machine guarding, abrasive wheel safety, and hot-work permit references.',
      applications: [
        {
          industrySector: 'Marine Repair Workshops',
          applicationTitle: 'Shaft Machining & Fabrication Support',
          description: 'Produces bushes, flanges, and bracketry supporting vessel repairs.',
        },
      ],
      components: [
        {
          name: 'Lathe Chuck, Spindle Guard & Emergency Foot Brake',
          subsystem: 'Machining & Guarding',
          purpose: 'Holds workpieces securely with interlocking chuck guards and rapid E-stop.',
          technicalNotes: 'Never wear loose clothing or gloves near rotating lathe spindles.',
          diagramLabel: 'MWK1',
        },
      ],
      skillSlugs: ['welding-fabrication', 'cad-engineering-drawings'],
      trainingIds: ['seed-trn-2'],
    },
    // Specific Non-Surface-Level Machines Across Categories A–E
    {
      id: 'seed-mach-a7',
      categoryCode: 'A',
      subcategory: 'Low-Speed Main Propulsion',
      name: 'Two-Stroke Crosshead Uniflow Marine Diesel Engine',
      slug: 'two-stroke-crosshead-uniflow-marine-diesel-engine',
      classification: 'Single-Acting Crosshead 2-Stroke Uniflow Scavenged Diesel',
      typicalEnvironment: 'Ocean-going cargo carriers, tankers, and large coastal bulkers',
      summary:
        'Long-stroke slow-speed propulsion engine driving a fixed-pitch propeller directly without a reduction gearbox, separating combustion cylinder lubrication from crankcase system oil via a piston-rod stuffing box.',
      status: MachineryKnowledgeStatus.PUBLISHED,
      missingFieldsNotes: 'OEM bore/stroke specific Pmax, SFOC curves, and cylinder oil feed algorithms must come from the installed engine sea-trial dossier.',
      applications: [
        {
          industrySector: 'Deep-Sea & Coastal Cargo Shipping',
          applicationTitle: 'Direct-Drive Main Propulsion',
          description: 'Delivers high low-rpm torque directly to large-diameter fixed-pitch propellers at optimal hydrodynamic efficiency.',
        },
      ],
      components: [
        {
          name: 'Crosshead Pin, Guide Shoes & Connecting Rod',
          subsystem: 'Running Gear Kinematics',
          purpose: 'Converts vertical piston-rod force into crankpin rotation while absorbing lateral guide thrust away from the cylinder liner.',
          technicalNotes: 'Inspect crosshead white-metal bearing temperature trends and guide-shoe clearance indicators per OEM schedule.',
          diagramLabel: '2S1',
        },
        {
          name: 'Piston-Rod Stuffing Box & Scraper Rings',
          subsystem: 'Crankcase Isolation',
          purpose: 'Seals pressurised scavenge air from entering the crankcase and scrapes contaminated cylinder drain oil out of the scavenge space.',
          technicalNotes: 'Blocked stuffing-box drain tell-tales quickly contaminate crankcase sump oil with acidic combustion residues.',
          diagramLabel: '2S2',
        },
        {
          name: 'Hydraulic-Actuated Exhaust Valve & Air Spring',
          subsystem: 'Uniflow Gas Exchange',
          purpose: 'Opens centrally in the cylinder cover ahead of scavenge port uncovering so fresh scavenge air sweeps exhaust gas upward uniformly.',
          technicalNotes: 'Requires clean pneumatic air-spring supply and valve-spindle rotation check to prevent local hot-corrosion burning.',
          diagramLabel: '2S3',
        },
        {
          name: 'Cylinder Liner & Timed Cylinder Lubricators',
          subsystem: 'Tribology & Scavenge Ports',
          purpose: 'Supplies alkaline cylinder oil quills matched to fuel sulphur level to neutralise sulfuric acid and maintain hydrodynamic oil film.',
          technicalNotes: 'Scavenge port inspections through manifold doors reveal ring tension, carbon trumpeting, and vertical scuffing early.',
          diagramLabel: '2S4',
        },
      ],
      skillSlugs: ['marine-diesel-maintenance', 'preventive-maintenance-planning', 'root-cause-troubleshooting'],
      trainingIds: ['seed-trn-1', 'seed-trn-4'],
      beginnerOverview:
        'A two-stroke crosshead engine completes power, exhaust, and air intake in just two piston strokes (one crankshaft revolution) and turns slowly enough to connect straight to the ship propeller.',
      intermediatePrinciples:
        'Air compressed by turbochargers enters tilted scavenge ports at the bottom of the liner, swirling upward as the top exhaust valve opens (uniflow scavenging). The crosshead isolates the piston side-thrust, while a stuffing box around the piston rod keeps dirty residual-fuel combustion products out of the clean crankcase oil.',
      advancedAnalysis:
        'Thermal and mechanical limits depend on cylinder liner wall temperature relative to acid dew-point condensation (cold corrosion), electronically variable exhaust-valve closing for part-load Pcomp control, axial vibration damper condition at the crankshaft forward end, and jacket-water deaeration.',
      operationConcepts:
        'Pre-start sequences verify jacket water preheating, auxiliary scavenge blowers running below critical load, turning gear disengaged with interlock clear, and slow-turning checks before air start. Never sustain barred-speed torsional vibration rpm bands.',
      maintenancePrinciples:
        'Under-piston scavenge space cleaning removes ignitable sludge; check piston-ring radial wear and axial clearance at port scavenge inspections; test jacket-water nitrite/inhibitor chemistry routinely.',
      faultsDiagnostics:
        'White-smoke exhaust or falling Pcomp indicates burned exhaust valve seats or stuck/broken compression rings; high scavenge-box fire detector temperatures signal scavenge fire from ring blow-by and oil accumulation—reduce speed safely and follow OEM fire protocol.',
      safetyLimitations:
        'Crankcase oil-mist explosion relief doors, scavenge fire CO2/steam smothering boundaries, and turning-gear lockout-tagout are mandatory safety barriers.',
    },
    {
      id: 'seed-mach-a8',
      categoryCode: 'A',
      subcategory: 'Propulsion Transmission & Thrusters',
      name: 'Controllable Pitch Propeller (CPP) & Stern Tube Seal Assembly',
      slug: 'controllable-pitch-propeller-cpp-stern-tube-seal',
      classification: 'Hydraulically Actuated Pitch Hub with Pressurised Stern Tube Oil Seals',
      typicalEnvironment: 'Harbour tugs, offshore support vessels, coastal ferries, and survey craft',
      summary:
        'Propulsion transmission unit allowing blade pitch angle variation ahead, zero-thrust, and astern at constant unidirectional shaft rotation, paired with multi-lip stern tube shaft seals.',
      status: MachineryKnowledgeStatus.PUBLISHED,
      missingFieldsNotes: 'OEM OD-box servo valve curves and hub bolt torque specs require class-approved vessel manuals.',
      applications: [
        {
          industrySector: 'Harbour Tugs & Workboats',
          applicationTitle: 'Rapid Manoeuvring & Bollard Pull Control',
          description: 'Enables smooth thrust reversal and shaft-generator constant speed without reversing engine direction.',
        },
      ],
      components: [
        {
          name: 'Oil Distribution Box (OD-Box) & Feedback Rod',
          subsystem: 'Pitch Hydraulic Control',
          purpose: 'Transfers pressurised hydraulic oil from stationary servo valves into the rotating hollow propeller shaft.',
          technicalNotes: 'Monitor feedback-rod mechanical play and servo return-oil filter differential pressure.',
          diagramLabel: 'CPP1',
        },
        {
          name: 'Propeller Hub Crosshead & Crank-Pin Rings',
          subsystem: 'Blade Actuation',
          purpose: 'Converts axial hydraulic servo-piston stroke inside the hub into synchronous blade-root rotation.',
          technicalNotes: 'Hub oil contamination with seawater indicates outer blade-foot O-ring distress.',
          diagramLabel: 'CPP2',
        },
        {
          name: 'Forward & Aft Lip-Type Stern Tube Seals & Header Tanks',
          subsystem: 'Hull Boundary Sealing',
          purpose: 'Maintains static oil pressure slightly above external seawater draft (or air-barrier balance) to prevent seawater ingress and oil pollution.',
          technicalNotes: 'Check daily header-tank oil consumption and drain sample water trap per VGP / MARPOL records.',
          diagramLabel: 'CPP3',
        },
      ],
      skillSlugs: ['hydraulic-systems-diagnostics', 'preventive-maintenance-planning'],
      trainingIds: ['seed-trn-5'],
      beginnerOverview:
        'Instead of reversing the engine to go astern, a Controllable Pitch Propeller twists its blades inside the hub using hydraulic oil so the ship moves ahead, stops, or goes astern smoothly.',
      intermediatePrinciples:
        'Bridge combinator levers coordinate both engine governor speed and pitch servo demand via the OD-box. Pressurised oil flows through concentric pipes inside the bored tailshaft to move a hub servo piston linked to each blade crank ring.',
      advancedAnalysis:
        'System integrity relies on combinator curve matching (avoiding engine lugging/overload at high pitch + low rpm), proportional pitch-feedback linearity, and stern-tube static seal pressure differential above vessel draught to avoid sheen discharge.',
      operationConcepts:
        'Engage pitch pumps prior to main engine start and verify full-ahead to full-astern stroke calibration during harbour pre-departure checks.',
      maintenancePrinciples:
        'Sample stern-tube and CPP hub oil regularly for water content and wear metals; verify emergency manual pitch-locking pins are known to watchkeepers.',
      faultsDiagnostics:
        'Uncommanded pitch creep points to internal hub servo seal bypass or proportional spool hunting; rising stern-tube header-tank level suggests aft seal seawater ingress requiring diver inspection.',
      safetyLimitations:
        'Ensure zero-pitch shaft rotation stays clear of divers and mooring lines; lock mechanical turning/pitch pins before divers inspect blades.',
    },
    {
      id: 'seed-mach-b7',
      categoryCode: 'B',
      subcategory: 'Compressed Air Systems',
      name: 'Two-Stage 30-Bar Water-Cooled Starting Air Compressor',
      slug: 'two-stage-30-bar-water-cooled-starting-air-compressor',
      classification: 'Reciprocating Two-Stage Intercooled High-Pressure Air Compressor',
      typicalEnvironment: 'Vessel main/auxiliary engine rooms and harbour dockyard air plants',
      summary:
        'High-pressure reciprocating compressor raising ambient engine-room air through LP compression, intercooling, and HP compression to charge 30-bar air receivers for diesel engine starting.',
      status: MachineryKnowledgeStatus.PUBLISHED,
      missingFieldsNotes: 'OEM valve spring lift tolerances and receiver hydro-test intervals belong to class survey documentation.',
      applications: [
        {
          industrySector: 'Vessel Engine Rooms',
          applicationTitle: 'Main Engine Air-Start Receiver Charging',
          description: 'Replenishes twin main air bottles for bridge/local starting and control air supply.',
        },
      ],
      components: [
        {
          name: 'LP & HP Stepped Piston & Cylinder Jackets',
          subsystem: 'Compression Stages',
          purpose: 'Compresses air in two pressure ratios to limit discharge temperature and avoid lube-oil auto-ignition.',
          technicalNotes: 'Verify cooling jacket flow and scale-free passages so HP discharge stays below safe thermal limits.',
          diagramLabel: 'AC1',
        },
        {
          name: 'Concentric Plate Suction & Delivery Valves',
          subsystem: 'Gas Flow Control',
          purpose: 'Automatic spring-loaded plate valves opening on pressure differential each stroke.',
          technicalNotes: 'Carbonised or cracked HP delivery plates cause hot air re-breathing and rapid intercooler pressure spikes.',
          diagramLabel: 'AC2',
        },
        {
          name: 'Intercooler, Aftercooler & Automatic Moisture Drain Unloaders',
          subsystem: 'Cooling & Unloading',
          purpose: 'Removes heat of compression between stages, condenses moisture, and vents stage cylinders on startup/stop so motor starts unloaded.',
          technicalNotes: 'Blocked drain solenoids risk water hammer (hydrostatic lock) inside the HP head.',
          diagramLabel: 'AC3',
        },
        {
          name: 'Safety Relief Valves & Intercooler Bursting Disc / Fusible Plug',
          subsystem: 'Overpressure Protection',
          purpose: 'Protects LP/HP casings and air receivers against blocked discharge valves or cooling-water failure.',
          technicalNotes: 'Test lifting freedom under class/OEM supervision; never plug fusible safety devices.',
          diagramLabel: 'AC4',
        },
      ],
      skillSlugs: ['marine-diesel-maintenance', 'preventive-maintenance-planning', 'root-cause-troubleshooting'],
      trainingIds: ['seed-trn-1', 'seed-trn-2'],
      beginnerOverview:
        'Ships use compressed air at around 30 bar—not tiny starter motors—to spin large diesel engines. This compressor squeezes air twice with cooling in between.',
      intermediatePrinciples:
        'Compressing air in one step up to 30 bar would overheat oil mist dangerously. Dividing compression into LP and HP stages with a water-cooled intercooler approaches isothermal compression, lowering work input and keeping discharge air safer.',
      advancedAnalysis:
        'Valve-plate fatigue, water carryover into receivers, and mineral oil carbon build-up create fire risks inside discharge manifolds. Monitoring LP/HP stage pressure ratios isolates leaky suction vs. delivery valves cleanly.',
      operationConcepts:
        'Confirm cooling water circulation and open receiver drain cocks to blow out condensate before starting automatic pressure-switch operation.',
      maintenancePrinciples:
        'Inspect concentric valves for carbon deposits, clean copper intercooler tubes, verify unloader solenoid actuation, and use only OEM-grade compressor lubricant.',
      faultsDiagnostics:
        'High LP interstage pressure indicates faulty HP suction valve; low LP interstage pressure indicates leaking LP delivery/suction valve; sluggish pressure build signals worn piston rings or leaking unloader.',
      safetyLimitations:
        'Lock out motor starter and vent trapped HP casing pressure completely before removing valve covers. Never use starting air lines for breathing air.',
    },
    {
      id: 'seed-mach-b8',
      categoryCode: 'B',
      subcategory: 'Fuel & Lube Conditioning',
      name: 'Self-Cleaning Disc-Stack Centrifugal Fuel Oil Purifier',
      slug: 'self-cleaning-disc-stack-centrifugal-fuel-oil-purifier',
      classification: 'High-Speed Disc-Stack Centrifuge with Hydraulic Sliding Bowl',
      typicalEnvironment: 'Engine room purifier flats treating HFO, MGO, and system lubricating oils',
      summary:
        'High-speed centrifugal separator generating thousands of Gs across an inclined conical disc stack to strip water and catalytic/solid fines from fuel and lubricating oils, with automatic hydraulic sludge shooting.',
      status: MachineryKnowledgeStatus.PUBLISHED,
      missingFieldsNotes: 'Exact gravity disc bore tables and operating-water solenoid timings require the OEM separator chart.',
      applications: [
        {
          industrySector: 'Commercial Shipping',
          applicationTitle: 'Fuel & Lube Oil Purification',
          description: 'Protects precision fuel injection pumps and bearings from abrasive cat-fines and water corrosion.',
        },
      ],
      components: [
        {
          name: 'Conical Disc Stack & Distributor',
          subsystem: 'Centrifugal Separation',
          purpose: 'Splits oil into thin laminar films between closely spaced discs so dense water and solids migrate rapidly outward.',
          technicalNotes: 'Clean disc gaps evenly; missing or mismatched discs cause dynamic rotor imbalance.',
          diagramLabel: 'SEP1',
        },
        {
          name: 'Gravity Disc / Water-Oil Interface Ring',
          subsystem: 'Phase Interface Control',
          purpose: 'Sets the hydrostatic balance radius between heavy water phase and light clean-oil phase (purifier mode) or seals water outlet (clarifier mode).',
          technicalNotes: 'Undersized gravity disc pushes oil out the water waste port ("broken water seal"); oversized disc sends water with clean oil.',
          diagramLabel: 'SEP2',
        },
        {
          name: 'Sliding Bowl Bottom & Operating Water Parings',
          subsystem: 'Automatic Desludging',
          purpose: 'Uses controlled hydraulic closing water beneath the sliding bowl bottom to hold solids sealed, then momentarily drains it to shoot sludge out bowl ports.',
          technicalNotes: 'Scale or sludge in operating-water nozzles slows closing and trips bowl-opening alarms.',
          diagramLabel: 'SEP3',
        },
        {
          name: 'Paring Disc (Centripetal Pump) & Back-Pressure Valve',
          subsystem: 'Discharge Pumping',
          purpose: 'Stationary impeller-like paring disc converts kinetic rotation of clean oil at bowl top into pressurised discharge flow.',
          technicalNotes: 'Adjust outlet back-pressure per OEM guide to stabilise interface position.',
          diagramLabel: 'SEP4',
        },
      ],
      skillSlugs: ['marine-diesel-maintenance', 'preventive-maintenance-planning', 'root-cause-troubleshooting'],
      trainingIds: ['seed-trn-1', 'seed-trn-4'],
      beginnerOverview:
        'Spinning very fast inside a heavy steel bowl, this machine throws heavy water and dirt particles outward while pushing clean fuel or lube oil toward the centre.',
      intermediatePrinciples:
        'By heating oil to reduce viscosity and selecting the right gravity disc for fuel density, Stokes-law settling inside narrow disc channels separates micron-scale solids and water continuously without stopping for manual bowl cleaning.',
      advancedAnalysis:
        'Resonant critical-speed vibration during spin-up, vertical worm-wheel/friction-clutch wear, water-seal breakdown during displacement-water feeding, and catalytic fine (Al+Si) removal efficiency govern engine wear protection.',
      operationConcepts:
        'Bring bowl to rated speed (monitoring motor amperage drop as friction clutch locks up), supply sealing water, then crack feed slowly at controlled heater temperature.',
      maintenancePrinciples:
        'Wait for zero-rpm standstill before loosening lock-ring (left-hand threads are common); verify bowl-hood torque marks and replace Viton O-rings cleanly.',
      faultsDiagnostics:
        'Oil pouring from sludge/water discharge during operation signals broken water seal, wrong gravity disc, or clogged closing-water supply; sudden vibration signals uneven sludge cake buildup.',
      safetyLimitations:
        'High-energy rotating assembly: never open hood clamps until revolution counter stops completely, and isolate heating steam/electric oil heaters prior to opening.',
    },
    {
      id: 'seed-mach-c6',
      categoryCode: 'C',
      subcategory: 'Cargo Lifting Gear',
      name: 'Electro-Hydraulic Luffing & Slewing Deck Cargo Crane',
      slug: 'electro-hydraulic-luffing-slewing-deck-cargo-crane',
      classification: 'Pedestal-Mounted Closed/Semi-Closed Loop Hydraulic Jib Crane',
      typicalEnvironment: 'General cargo vessels, supply ships, and offshore support decks',
      summary:
        'Pedestal-mounted marine cargo crane integrating electric-motor-driven variable-displacement hydraulic pumps for independent hoisting, luffing, and 360-degree slewing with load-limiting safety interlocks.',
      status: MachineryKnowledgeStatus.PUBLISHED,
      missingFieldsNotes: 'SWL load charts, slewing ring bolt tensioning, and wire-rope discard criteria require Flag/Class Cargo Gear Register.',
      applications: [
        {
          industrySector: 'Offshore Supply & Coastal Cargo',
          applicationTitle: 'At-Sea & Berth Cargo Handling',
          description: 'Transfers containers, stores, and subsea spares safely under controlled dynamic load curves.',
        },
      ],
      components: [
        {
          name: 'Variable-Displacement Axial Piston Pumps & Slip-Ring Feed',
          subsystem: 'Hydraulic Power Pack',
          purpose: 'Delivers infinitely variable oil flow for smooth stepless speed control from electric power routed through pedestal slip rings.',
          technicalNotes: 'Case-drain flow rise and boost-charge pressure drop signal internal pump wear.',
          diagramLabel: 'DC1',
        },
        {
          name: 'Counterbalance (Overcentre) & Fail-Safe Multi-Disc Hoist Brake',
          subsystem: 'Load Holding & Safety',
          purpose: 'Prevents suspended loads from accelerating/dropping under gravity and automatically clamps drum via springs when pilot pressure is lost.',
          technicalNotes: 'Never back off counterbalance relief settings under load.',
          diagramLabel: 'DC2',
        },
        {
          name: 'Hoist/Luff Limit Switches & Load-Moment Indicator (LMI)',
          subsystem: 'Operational Protection',
          purpose: 'Cuts hoisting/luffing motion before hook two-blocking, slack-rope unspooling, or jib over-topping.',
          technicalNotes: 'Test upper/lower hoist and maximum/minimum jib luff limits before every cargo shift.',
          diagramLabel: 'DC3',
        },
      ],
      skillSlugs: ['hydraulic-systems-diagnostics', 'cargo-handling-safety', 'preventive-maintenance-planning'],
      trainingIds: ['seed-trn-5', 'seed-trn-6'],
      beginnerOverview:
        'A ship deck crane lifts heavy cargo using hydraulic oil driven by electric motors inside its tower, while automatic brakes lock the load whenever the joysticks return to neutral.',
      intermediatePrinciples:
        'Tilting swashplates in axial piston pumps modulate flow proportionally to joystick tilt. Counterbalance valves hold luffing cylinders and winch motors against overrunning gravity loads until pilot pressure opens controlled lowering.',
      advancedAnalysis:
        'Dynamic amplification factors at sea, slewing bearing rocking-test clearance trends, hydraulic oil aeration/water contamination control, and anti-two-block fail-safe loop diagnostics determine crane reliability.',
      operationConcepts:
        'Warm hydraulic tank oil gently before full-load lifts; respect outreach-dependent SWL curves; never side-drag cargo across decks.',
      maintenancePrinciples:
        'Perform wire-rope magnetic/visual broken-wire checks, lubricate slewing pinion gear teeth, and sample hydraulic oil cleanly.',
      faultsDiagnostics:
        'Jerky lowering indicates air in counterbalance pilot lines or mis-damped orifice; slow slewing under load suggests internal motor leakage or relief valve bypass.',
      safetyLimitations:
        'Obey Safe Working Load (SWL) charts, never bypass limit switches or LMI cutouts, and keep crew out of suspended-load swing zones.',
    },
    {
      id: 'seed-mach-c7',
      categoryCode: 'C',
      subcategory: 'Anchoring & Mooring Systems',
      name: 'Combined Hydraulic Anchor Windlass & Constant-Tension Mooring Winch',
      slug: 'combined-hydraulic-anchor-windlass-mooring-winch',
      classification: 'Heavy-Duty Deck Hydraulic Windlass with Gypsy, Drum & Brake',
      typicalEnvironment: 'Forecastle and poop decks of commercial ships, tugs, and barges',
      summary:
        'Forecastle machinery pairing a toothed cable lifter (gypsy) for anchor chain retrieval, split mooring drums with band brakes, warping ends, and mechanical chain-stopper load transfer.',
      status: MachineryKnowledgeStatus.PUBLISHED,
      missingFieldsNotes: 'Brake-holding torque ratings (45%/60%/80% MBL) and chain-stud wear limits belong to vessel class certificates.',
      applications: [
        {
          industrySector: 'Port Calls & Anchorage Operations',
          applicationTitle: 'Anchoring & Berth Line Tensioning',
          description: 'Controls controlled anchor let-go, heave-in, and mooring line tension during tidal range shifts.',
        },
      ],
      components: [
        {
          name: 'Toothed Cable Lifter (Gypsy) & Dog Clutch',
          subsystem: 'Anchor Chain Drive',
          purpose: 'Engages stud-link anchor chain links mechanically when clutched to the main gear shaft, or declutches for free-fall/brake-controlled dropping.',
          technicalNotes: 'Verify clutch jaws fully engage before lifting anchor.',
          diagramLabel: 'AW1',
        },
        {
          name: 'Manual Handwheel Screw Band Brake & Lining',
          subsystem: 'Static Holding & Paying Out',
          purpose: 'Modulates anchor drop speed and secures mooring drums at static berth holding capacity.',
          technicalNotes: 'Check brake lining thickness and salt-seized screw threads regularly; grease linkage without contaminating lining.',
          diagramLabel: 'AW2',
        },
        {
          name: 'Guillotine / Pawl Chain Stopper & Devil’s Claw',
          subsystem: 'Sea-Passage Load Lock',
          purpose: 'Transfers anchor sea-lashing forces directly to the reinforced deck structure so windlass gears and brakes are relieved at sea.',
          technicalNotes: 'Always engage chain stopper and devil’s claw prior to sea passage.',
          diagramLabel: 'AW3',
        },
      ],
      skillSlugs: ['hydraulic-systems-diagnostics', 'cargo-handling-safety'],
      trainingIds: ['seed-trn-5', 'seed-trn-2'],
      beginnerOverview:
        'An anchor windlass raises and lowers the ship heavy anchor chain using a notched wheel called a gypsy, while attached drums wind thick mooring ropes when tying up at port.',
      intermediatePrinciples:
        'High-torque low-speed hydraulic motors (or geared drives) power the main shaft. Mooring drums operate either clutched to the drive or statically on band brakes designed to slip before snapping mooring ropes.',
      advancedAnalysis:
        'Band-brake holding tests using calibrated hydraulic jacks verify slip threshold below line Minimum Breaking Load (MBL); hawse-pipe washdown and chain-locker bitter-end weak links ensure emergency release capability.',
      operationConcepts:
        'Always wear PPE including eye/face shields during anchor drop (rust/mud spray), keep clear of snap-back zones on mooring decks, and avoid sudden shock loads.',
      maintenancePrinciples:
        'Free frozen band-brake toggle pins, inspect gypsy whelps for chain slip wear, and confirm winch relief valves match deck design.',
      faultsDiagnostics:
        'Brake slipping below berth load signals glazed/oil-soaked linings or bottomed screw threads; chain jumping gypsy whelps indicates worn pocket dimensions or wrong chain calibration.',
      safetyLimitations:
        'Never leave anchor weight solely on the windlass brake at sea, and enforce strict snap-back hazard awareness on all mooring decks.',
    },
    {
      id: 'seed-mach-d6',
      categoryCode: 'D',
      subcategory: 'Vessel Manoeuvring & Safety',
      name: 'Electro-Hydraulic Four-Ram / Rotary-Vane Steering Gear System',
      slug: 'electro-hydraulic-four-ram-rotary-vane-steering-gear',
      classification: 'Dual-Redundant SOLAS Ch. II-1 Hydraulic Rudder Actuator',
      typicalEnvironment: 'Steering gear compartments above rudder stocks on commercial vessels',
      summary:
        'Safety-critical hydraulic actuator turning the rudder stock up to 35 degrees port/starboard via twin independent power packs, mechanical hunting-gear feedback, and emergency isolating valves.',
      status: MachineryKnowledgeStatus.PUBLISHED,
      missingFieldsNotes: 'Vessel-specific hard-over-to-hard-over timings (28s SOLAS baseline) and relief valve bar settings must come from official class booklet.',
      applications: [
        {
          industrySector: 'Commercial & Coastal Shipping',
          applicationTitle: 'Primary & Emergency Rudder Control',
          description: 'Executes bridge helm orders reliably with automatic hydraulic redundancy if one power unit trips.',
        },
      ],
      components: [
        {
          name: 'Twin Independent Hydraulic Power Packs (Pump Unit 1 & 2)',
          subsystem: 'Redundant Hydraulic Supply',
          purpose: 'Provides segregated variable-delivery pumps and emergency power supply so failure of one circuit leaves steering capability intact.',
          technicalNotes: 'Both packs run together during confined port waters and pilotage per bridge safety orders.',
          diagramLabel: 'SG1',
        },
        {
          name: 'Four-Ram Cylinders & Rapson Slide Crosshead (or Rotary Vane)',
          subsystem: 'Torque Transmission',
          purpose: 'Converts hydraulic oil pressure into high rudder-stock turning torque without side-bending the stock.',
          technicalNotes: 'Check ram gland sealing and Rapson-slide grease lubrication cleanly.',
          diagramLabel: 'SG2',
        },
        {
          name: 'Hunting Gear Linkage / Follow-Up Potentiometer',
          subsystem: 'Feedback Nulling',
          purpose: 'Stops pump stroke/flow automatically once actual rudder angle matches commanded bridge angle.',
          technicalNotes: 'Seized hunting-gear pins cause continuous rudder hunting or hard-over runaway.',
          diagramLabel: 'SG3',
        },
        {
          name: 'Bypass, Isolating & Double-Shock Relief Valves',
          subsystem: 'Emergency Isolation',
          purpose: 'Permits rapid isolation of a ruptured ram pair so the vessel retains 50% steering capability on the remaining pair.',
          technicalNotes: 'Post local valve diagram clearly inside the steering compartment with emergency change-over steps.',
          diagramLabel: 'SG4',
        },
      ],
      skillSlugs: ['hydraulic-systems-diagnostics', 'preventive-maintenance-planning', 'root-cause-troubleshooting'],
      trainingIds: ['seed-trn-5', 'seed-trn-2'],
      beginnerOverview:
        'The steering gear sits at the stern directly over the rudder and uses powerful hydraulic oil rams to turn the ship rudder smoothly whenever the bridge turns the wheel.',
      intermediatePrinciples:
        'SOLAS regulations mandate redundant power units, separate piping/isolating capability, and emergency non-follow-up local control. When the helm demands 15 degrees port, the hunting gear tilts the pump swashplate until rudder feedback pulls the linkage back to neutral.',
      advancedAnalysis:
        'Hydraulic oil cleanliness (preventing proportional/pilot spool stiction), rudder carrier bearing clearance checks, shock-valve lifting under heavy quartering seas, and low-level tank isolation rules maintain compliance.',
      operationConcepts:
        'SOLAS Ch. V pre-departure testing requires checking main and auxiliary steering, local control, bridge/steering-flat communication, and rudder-angle indicator synchronisation.',
      maintenancePrinciples:
        'Bleed air from ram cylinders after seal work, check emergency reserve hydraulic tank full, and verify low-oil-level alarms functionally.',
      faultsDiagnostics:
        'Rudder lagging or drifting suggests internal ram-piston seal bypass or unbled air; asymmetrical turning torque signals choked isolating valve or biased hunting linkage.',
      safetyLimitations:
        'Keep non-skid gratings oil-free and grab-rails intact inside steering flats; post clear SOLAS emergency steering changeover instructions permanently.',
    },
    {
      id: 'seed-mach-d7',
      categoryCode: 'D',
      subcategory: 'Marine Pollution Prevention',
      name: '15-ppm Coalescing Bilge Oily Water Separator (OWS)',
      slug: '15-ppm-coalescing-bilge-oily-water-separator',
      classification: 'MARPOL Annex I Multi-Stage Gravity & Coalescing Bilge Separator',
      typicalEnvironment: 'Engine-room bilge treatment flats on all commercial vessels >= 400 GT',
      summary:
        'Environmental protection unit separating trace engine-room oil from bilge water down below 15 parts per million using gravity settling, oleophilic coalescing stages, and an optical 15-ppm bilge alarm.',
      status: MachineryKnowledgeStatus.PUBLISHED,
      missingFieldsNotes: 'Vessel Oil Record Book serials and OCM calibration certificates belong to onboard MARPOL files.',
      applications: [
        {
          industrySector: 'Commercial Vessel Compliance',
          applicationTitle: 'Engine Room Bilge Treatment',
          description: 'Prevents oily bilge discharge at sea by routing effluent >15 ppm automatically back to the bilge/sludge tank.',
        },
      ],
      components: [
        {
          name: 'Helical-Rotor / Eccentric Screw Feed Pump',
          subsystem: 'Low-Shear Intake',
          purpose: 'Delivers bilge water gently at low speed so oil droplets do not emulsify into tiny stable droplets.',
          technicalNotes: 'Never substitute high-shear centrifugal pumps on OWS suction.',
          diagramLabel: 'OWS1',
        },
        {
          name: 'Stage 1 Gravity Baffles & Stage 2 Oleophilic Coalescer Cartridge',
          subsystem: 'Oil-Water Separation',
          purpose: 'Floats free oil in Stage 1 and merges microscopic droplets into larger rising globules inside oleophilic media.',
          technicalNotes: 'Detergents and cleaning chemicals in bilges poison coalescer fibres and cause chronic 15-ppm failures.',
          diagramLabel: 'OWS2',
        },
        {
          name: '15-ppm Oil Content Monitor (OCM) & 3-Way Stopping Valve',
          subsystem: 'MARPOL Discharge Safeguard',
          purpose: 'Measures effluent ppm continuously with optical scatter sensors, logs GPS/date memory, and snaps the 3-way valve to recirculate if >= 15 ppm.',
          technicalNotes: 'Tampering with sample water valves or sensor leads is a severe MARPOL violation.',
          diagramLabel: 'OWS3',
        },
      ],
      skillSlugs: ['preventive-maintenance-planning', 'root-cause-troubleshooting'],
      trainingIds: ['seed-trn-2', 'seed-trn-4'],
      beginnerOverview:
        'An Oily Water Separator cleans watery bilge leaks before any water can be pumped overboard, automatically blocking discharge if oil content reaches 15 parts per million.',
      intermediatePrinciples:
        'Using an eccentric helical-screw pump avoids emulsifying oil. Stage 1 removes bulk free oil via density difference, while Stage 2 coalescing media merges fine suspended droplets; the OCM monitors optical turbidity/fluorescence and commands the 3-way valve.',
      advancedAnalysis:
        'Surfactant emulsions from bilge degreasers bypass standard mechanical coalescers; OCM data-logger tampering detection, clean-water zero-check verification, and Chief Engineer lock-out controls govern Port State Control readiness.',
      operationConcepts:
        'Pre-fill separator completely with clean sea/fresh water, test OCM alarm & 3-way recirculation actuation using clean-water check first, and record start/stop positions in the Oil Record Book.',
      maintenancePrinciples:
        'Flush optical cell gently, drain separated sludge oil proactively, and enforce strict no-detergent policy inside engine-room bilge wells.',
      faultsDiagnostics:
        'High ppm reading even with clean test water indicates dirty OCM optical cell; real elevated ppm during bilge feed signals emulsified bilge chemicals or saturated coalescer elements.',
      safetyLimitations:
        'Strictly regulated under MARPOL Annex I. Never bypass the 3-way valve or supply unauthorised fresh water dilution to trick the OCM.',
      references: [
        {
          title: 'IMO MARPOL Annex I — Prevention of Pollution by Oil',
          publisher: 'International Maritime Organization (IMO)',
          resourceType: MachineryResourceType.STANDARD_REGULATORY,
          sourceAuthority: ResourceSourceAuthority.STANDARDS_BODY,
          sourceUrl: 'https://www.imo.org/en/OurWork/Environment/Pages/OilPollution-Default.aspx',
        },
      ],
    },
    {
      id: 'seed-mach-e6',
      categoryCode: 'E',
      subcategory: 'Dry-Dock & Caisson Pumping',
      name: 'Dry-Dock Dewatering Vertical Mixed-Flow Turbine Pump Station',
      slug: 'dry-dock-dewatering-vertical-turbine-pump-station',
      classification: 'Submerged Caisson Vertical Mixed-Flow Dewatering & Drainage Pump',
      typicalEnvironment: 'Shipyard graving docks, floating-dock pontoons, and port flood sumps',
      summary:
        'High-volume low-to-medium head vertical pumping station dewatering graving dry docks safely as vessels settle onto keel blocks, integrated with anti-vortex sumps and non-return sluice gates.',
      status: MachineryKnowledgeStatus.PUBLISHED,
      missingFieldsNotes: 'Exact dock-basin dewatering head curves and block-loading calculations belong to dockmaster engineering manuals.',
      applications: [
        {
          industrySector: 'Shipyards & Graving Docks',
          applicationTitle: 'Controlled Basin Dewatering',
          description: 'Lowers dock water level steadily for diver block alignment and hull exposure without destabilising vessel trim.',
        },
      ],
      components: [
        {
          name: 'Vertical Suction Bellmouth & Anti-Vortex Intake Baffles',
          subsystem: 'Sump Hydraulics',
          purpose: 'Guides high-volume seawater smoothly into impeller eyes while preventing air-drawing surface vortices at low dock levels.',
          technicalNotes: 'Clear sunken timber, barnacle debris, and plastic sheets from sump screens prior to pumping.',
          diagramLabel: 'DDP1',
        },
        {
          name: 'Mixed-Flow Impeller Bowl & Cutless-Rubber Line-Shaft Bearings',
          subsystem: 'Vertical Rotor Stack',
          purpose: 'Imparts axial and radial momentum up vertical column pipes supported by water-lubricated rubber bearings.',
          technicalNotes: 'Verify pre-lubrication clean-water flush on line bearings whenever running above low sump levels.',
          diagramLabel: 'DDP2',
        },
        {
          name: 'Counterweighted Non-Return Flap & Electric Sluice Gate Valve',
          subsystem: 'Discharge Isolation',
          purpose: 'Prevents reverse flooding back into the dry-dock basin when main pump motors stop.',
          technicalNotes: 'Inspect hinge pins and rubber valve seat sealing every dock cycle.',
          diagramLabel: 'DDP3',
        },
      ],
      skillSlugs: ['preventive-maintenance-planning', 'root-cause-troubleshooting'],
      trainingIds: ['seed-trn-2', 'seed-trn-4'],
      beginnerOverview:
        'When a ship enters a dry dock and the gate closes, massive vertical pumps drain millions of litres of seawater out of the basin so workers can repair the dry hull.',
      intermediatePrinciples:
        'Mixed-flow bowls balance high volumetric flow with rising static head as dock level drops toward the floor. Soft-starters or Variable Frequency Drives limit electrical inrush and water-hammer surges on discharge culverts.',
      advancedAnalysis:
        'NPSHa drops sharply near final basin stripping, requiring drainage-pump handoff to prevent severe cavitation; shaft whip, seal leakage in pump galleries, and motor winding insulation resistance govern reliability.',
      operationConcepts:
        'Coordinate dewatering pauses at critical vessel block-touch water levels under Dockmaster command so divers verify keel-block alignment.',
      maintenancePrinciples:
        'Megger motor windings after damp idle periods, test sump high-water float alarms, and inspect zinc sacrificial anodes inside pump columns.',
      faultsDiagnostics:
        'Severe rumbling noise near low basin levels points to vortex air entrainment or NPSH cavitation; motor overcurrent trip signals jammed impeller debris or rubbing wear rings.',
      safetyLimitations:
        'Never enter pump galleries or caissons without confined-space gas testing, electrical HV/LV lockout-tagout, and dockmaster permit.',
    },
    {
      id: 'seed-mach-e7',
      categoryCode: 'E',
      subcategory: 'Container Terminal Cranes',
      name: 'Ship-to-Shore (STS) Container Gantry Drive & Spreader Hydraulic System',
      slug: 'ship-to-shore-container-gantry-drive-spreader-system',
      classification: 'HV Rail-Mounted Gantry Hoist/Trolley Drive with Telescopic Spreader',
      typicalEnvironment: 'Deep-water container berths and coastal port terminals',
      summary:
        'Quayside container gantry system integrating high-voltage cable-reel power supply, regenerative main hoist/trolley drives, boom hoist machinery, and electro-hydraulic telescopic twistlock spreaders.',
      status: MachineryKnowledgeStatus.PUBLISHED,
      missingFieldsNotes: 'Terminal crane SWL charts, PLC safety signatures, and wind-speed shutoff limits belong to Port Authority OEM manuals.',
      applications: [
        {
          industrySector: 'Ports & Container Terminals',
          applicationTitle: 'Vessel Container Loading & Discharge',
          description: 'Transfers 20ft/40ft/twin-lift containers swiftly between cellular container ships and terminal tractor lanes.',
        },
      ],
      components: [
        {
          name: 'HV Cable Reel, Slip Rings & Regenerative AC Vector Drives',
          subsystem: 'Electrical Propulsion & Hoist',
          purpose: 'Feeds rail power to gantry motors and regenerates electrical energy back to the grid/resistors while lowering loaded containers.',
          technicalNotes: 'Verify slip-ring brush wear and inverter cooling fans cleanly.',
          diagramLabel: 'STS1',
        },
        {
          name: 'Main Hoist Drum, Wire Rope Reeving & Storm Rail Clamps',
          subsystem: 'Mechanical Structural Safety',
          purpose: 'Winds twin/quad hoist cables synchronously with anti-sway control and anchors crane rails automatically during high wind gusts.',
          technicalNotes: 'Confirm wind-anemometer interlock thresholds and hydraulic rail-clamp shoe grip.',
          diagramLabel: 'STS2',
        },
        {
          name: 'Telescopic Spreader, Twistlocks & Corner-Landing Pin Interlocks',
          subsystem: 'Container Attachment',
          purpose: 'Extends hydraulically between 20ft and 40ft container lengths and prevents twistlock rotation unless all four corner pins confirm flush landing.',
          technicalNotes: 'Inspect proximity sensors, hydraulic flipper arms, and twistlock crack-NDT intervals rigorously.',
          diagramLabel: 'STS3',
        },
      ],
      skillSlugs: ['hydraulic-systems-diagnostics', 'cargo-handling-safety', 'preventive-maintenance-planning'],
      trainingIds: ['seed-trn-5', 'seed-trn-6'],
      beginnerOverview:
        'Tall blue port gantry cranes straddle container ships and lower a rectangular hydraulic frame (the spreader) that locks onto all four top corners of a container.',
      intermediatePrinciples:
        'The machinery house atop the crane drives main hoist, boom hoist, and trolley drums via vector-controlled electric motors with fail-safe disc brakes. On the spreader, four mechanical landing pins actuate inductive interlock switches so twistlocks cannot unlock mid-air.',
      advancedAnalysis:
        'Fleet-angle wire rope fatigue around headblock sheaves, dynamic anti-skew trim cylinder balancing, regenerative braking chopper diagnostics, and spreader shock-absorber elastomer integrity sustain berth productivity.',
      operationConcepts:
        'Check rail-track clear of vehicles/obstacles, confirm storm pins retracted only when wind anemometers are well below operational limits, and verify spreader 4-corner green lock lights.',
      maintenancePrinciples:
        'Test emergency disc brakes dynamically, perform scheduled NDT dye-penetrant inspections on twistlocks, and check cable-reel limit switches.',
      faultsDiagnostics:
        'Twistlocks refusing to lock on container top indicates bent corner landing pin or misadjusted proximity sensor; gantry travel skew fault points to encoder discrepancy across waterside vs. landside bogies.',
      safetyLimitations:
        'Never override corner-landing twistlock interlocks or wind-alarm shutdowns. Enforce strict HV lockout-tagout and fall-arrest harnesses at boom height.',
    },
  ];

  for (const spec of machinerySpecs) {
    const categoryId = catIdByCode.get(spec.categoryCode);
    if (!categoryId) continue;

    const isPublished = spec.status === MachineryKnowledgeStatus.PUBLISHED;

    await prisma.machinery.upsert({
      where: { slug: spec.slug },
      update: {
        categoryId,
        subcategory: spec.subcategory,
        name: spec.name,
        classification: spec.classification,
        typicalEnvironment: spec.typicalEnvironment,
        summary: spec.summary,
        status: spec.status,
        missingFieldsNotes: spec.missingFieldsNotes,
      },
      create: {
        id: spec.id,
        categoryId,
        subcategory: spec.subcategory,
        name: spec.name,
        slug: spec.slug,
        classification: spec.classification,
        manufacturerId: null, // Explicitly "Not yet verified" until OEM dossier attached
        modelSummary: null,
        typicalEnvironment: spec.typicalEnvironment,
        summary: spec.summary,
        diagramUrl: null,
        missingFieldsNotes: spec.missingFieldsNotes,
        status: spec.status,
        isSyntheticDemo: false,
        authorId: contributorId,
        reviewerId: isPublished ? adminId : null,
        reviewedAt: isPublished ? new Date('2026-12-01T10:00:00Z') : null,
        publishedAt: isPublished ? new Date('2026-12-01T10:30:00Z') : null,
        verificationNotes: isPublished
          ? 'General educational engineering profile reviewed by platform administration. Specific OEM operating limits must always come from official manuals.'
          : 'Awaiting technical reviewer verification and reference completion.',
      },
    });

    // Applications
    await prisma.machineryApplication.deleteMany({ where: { machineryId: spec.id } });
    if (spec.applications.length > 0) {
      await prisma.machineryApplication.createMany({
        data: spec.applications.map((a) => ({
          machineryId: spec.id,
          industrySector: a.industrySector,
          applicationTitle: a.applicationTitle,
          description: a.description,
        })),
      });
    }

    // Components
    await prisma.machineryComponent.deleteMany({ where: { machineryId: spec.id } });
    if (spec.components.length > 0) {
      await prisma.machineryComponent.createMany({
        data: spec.components.map((c, idx) => ({
          machineryId: spec.id,
          name: c.name,
          subsystem: c.subsystem,
          purpose: c.purpose,
          technicalNotes: c.technicalNotes,
          diagramLabel: c.diagramLabel,
          orderIndex: idx + 1,
        })),
      });
    }

    // Sections (Beginner / Intermediate / Advanced)
    const sectionRows: Array<{
      sectionType: MachinerySectionType;
      learningLevel: KnowledgeLearningLevel;
      title: string;
      content: string;
      orderIndex: number;
    }> = [];

    if (spec.beginnerOverview) {
      sectionRows.push({
        sectionType: MachinerySectionType.WORKING_PRINCIPLES,
        learningLevel: KnowledgeLearningLevel.BEGINNER,
        title: `How ${spec.name} Work (Beginner)`,
        content: spec.beginnerOverview,
        orderIndex: 1,
      });
    }
    if (spec.intermediatePrinciples) {
      sectionRows.push({
        sectionType: MachinerySectionType.WORKING_PRINCIPLES,
        learningLevel: KnowledgeLearningLevel.INTERMEDIATE,
        title: `Engineering Principles (${spec.name})`,
        content: spec.intermediatePrinciples,
        orderIndex: 2,
      });
    }
    if (spec.advancedAnalysis) {
      sectionRows.push({
        sectionType: MachinerySectionType.WORKING_PRINCIPLES,
        learningLevel: KnowledgeLearningLevel.ADVANCED,
        title: `Technical Systems Analysis (${spec.name})`,
        content: spec.advancedAnalysis,
        orderIndex: 3,
      });
    }
    if (spec.operationConcepts) {
      sectionRows.push({
        sectionType: MachinerySectionType.OPERATION,
        learningLevel: KnowledgeLearningLevel.INTERMEDIATE,
        title: 'General Operation Concepts (Educational Only)',
        content: spec.operationConcepts,
        orderIndex: 4,
      });
    }
    if (spec.maintenancePrinciples) {
      sectionRows.push({
        sectionType: MachinerySectionType.MAINTENANCE,
        learningLevel: KnowledgeLearningLevel.INTERMEDIATE,
        title: 'Preventive Maintenance Principles',
        content: spec.maintenancePrinciples,
        orderIndex: 5,
      });
    }
    if (spec.faultsDiagnostics) {
      sectionRows.push({
        sectionType: MachinerySectionType.FAULTS_DIAGNOSTICS,
        learningLevel: KnowledgeLearningLevel.ADVANCED,
        title: 'Common Fault Symptoms & Safe Diagnostics',
        content: spec.faultsDiagnostics,
        orderIndex: 6,
      });
    }
    if (spec.safetyLimitations) {
      sectionRows.push({
        sectionType: MachinerySectionType.SAFETY_LIMITATIONS,
        learningLevel: KnowledgeLearningLevel.BEGINNER,
        title: 'Safety Hazards, PPE & Operational Limitations',
        content: spec.safetyLimitations,
        orderIndex: 7,
      });
    }
    if (spec.skillsOverview) {
      sectionRows.push({
        sectionType: MachinerySectionType.SKILLS_TRAINING,
        learningLevel: KnowledgeLearningLevel.BEGINNER,
        title: 'Required Technical Skills & Training Pathways',
        content: spec.skillsOverview,
        orderIndex: 8,
      });
    }

    for (const row of sectionRows) {
      await prisma.machineryKnowledgeSection.upsert({
        where: {
          machineryId_sectionType_learningLevel: {
            machineryId: spec.id,
            sectionType: row.sectionType,
            learningLevel: row.learningLevel,
          },
        },
        update: {
          title: row.title,
          content: row.content,
          orderIndex: row.orderIndex,
        },
        create: {
          machineryId: spec.id,
          sectionType: row.sectionType,
          learningLevel: row.learningLevel,
          title: row.title,
          content: row.content,
          isGeneralEducational: true,
          orderIndex: row.orderIndex,
        },
      });
    }

    // Skill links
    for (const sSlug of spec.skillSlugs) {
      const skillId = skillBySlug.get(sSlug);
      if (!skillId) continue;
      await prisma.machinerySkill.upsert({
        where: { machineryId_skillId: { machineryId: spec.id, skillId } },
        update: {},
        create: {
          machineryId: spec.id,
          skillId,
          relevanceNotes: `Core competency area linked to ${spec.name}.`,
        },
      });
    }

    // Training links
    for (const trnId of spec.trainingIds) {
      await prisma.machineryTrainingLink.upsert({
        where: {
          machineryId_trainingOpportunityId: {
            machineryId: spec.id,
            trainingOpportunityId: trnId,
          },
        },
        update: {},
        create: {
          machineryId: spec.id,
          trainingOpportunityId: trnId,
          notes: `Recommended practical workshop for ${spec.name}.`,
        },
      });
    }

    // Credible references
    if (spec.references) {
      for (let i = 0; i < spec.references.length; i++) {
        const ref = spec.references[i]!;
        await prisma.machineryResource.upsert({
          where: { id: `seed-mres-${spec.id}-${i + 1}` },
          update: {},
          create: {
            id: `seed-mres-${spec.id}-${i + 1}`,
            machineryId: spec.id,
            title: ref.title,
            publisher: ref.publisher,
            publicationDate: 'Public Reference',
            resourceType: ref.resourceType,
            sourceAuthority: ref.sourceAuthority,
            sourceUrl: ref.sourceUrl,
            accessStatus: 'PUBLIC',
            verificationStatus: VerificationStatus.VERIFIED,
            status: MachineryKnowledgeStatus.PUBLISHED,
            isOfficialManufacturer: false,
            submittedById: adminId,
          },
        });
      }
    }

    // Initial review & version history for published records
    if (isPublished) {
      await prisma.knowledgeReview.upsert({
        where: { id: `seed-mrev-${spec.id}` },
        update: {},
        create: {
          id: `seed-mrev-${spec.id}`,
          machineryId: spec.id,
          reviewerId: adminId,
          decision: KnowledgeReviewDecision.APPROVED,
          notes: 'Approved general educational profile with safety disclaimers.',
        },
      });

      await prisma.knowledgeVersion.upsert({
        where: {
          machineryId_versionNumber: { machineryId: spec.id, versionNumber: 1 },
        },
        update: {},
        create: {
          machineryId: spec.id,
          versionNumber: 1,
          editedById: contributorId,
          changeSummary: 'Initial verified educational profile baseline.',
          snapshotJson: { name: spec.name, status: spec.status },
        },
      });
    }
  }

  // 3. Technical Liaisons & Additional Private Assistance Requests across Users
  const liaison = await prisma.technicalLiaison.upsert({
    where: { userId: contributorId },
    update: {},
    create: {
      id: 'seed-liaison-1',
      userId: contributorId,
      organisationId: 'seed-org-oceanworks',
      specialties: 'Marine Diesel Propulsion, Hydraulic Power Units, Deck Cranes',
      credentialsSummary: 'Demo authorised technical liaison for OceanWorks Technical Support (DEMO).',
      isVerified: true,
      isActive: true,
    },
  });

  await prisma.technicalLiaison.upsert({
    where: { userId: 'seed-user-sp-2' },
    update: {},
    create: {
      id: 'seed-liaison-2',
      userId: 'seed-user-sp-2',
      organisationId: 'seed-org-reefmarine',
      specialties: 'Bridge Electronics, AVR Controls, OCM Sensors & Steering Feedback',
      credentialsSummary: 'Demo authorised electrical/instrumentation liaison for Reef Marine Electronics (DEMO).',
      isVerified: true,
      isActive: true,
    },
  });

  await prisma.technicalLiaison.upsert({
    where: { userId: 'seed-user-sp-3' },
    update: {},
    create: {
      id: 'seed-liaison-3',
      userId: 'seed-user-sp-3',
      organisationId: 'seed-org-pwaniinstr',
      specialties: 'Boiler Flame Safeguard, Centrifugal Purifiers, OWS & Dry-Dock Pumping',
      credentialsSummary: 'Demo authorised auxiliary & environmental systems liaison for Pwani Instrumentation (DEMO).',
      isVerified: true,
      isActive: true,
    },
  });

  const assistanceRequestsSeed = [
    {
      id: 'seed-tar-1',
      machineryId: 'seed-mach-b4',
      requesterId: 'seed-user-cand-1',
      liaisonId: liaison.id,
      machineryName: 'Hydraulic Power Units',
      manufacturerName: 'Not yet verified',
      modelName: 'Not yet verified',
      technicalCategory: 'Fluid Power & Hydraulics',
      issueTitle: 'Educational clarification on HPU oil cleanliness monitoring (Demo)',
      description:
        'Seeking guidance on standard non-intrusive oil sampling intervals and ISO 4406 cleanliness reference documentation for coastal tug hydraulic packs.',
      preferredContact: 'In-app / Email',
      status: TechnicalAssistanceStatus.ASSIGNED,
      resolutionNotes: 'Assigned to OceanWorks Technical Liaison for educational reference response.',
    },
    {
      id: 'seed-tar-2',
      machineryId: 'seed-mach-a1',
      requesterId: 'seed-user-emp-1',
      liaisonId: null,
      machineryName: 'Main Marine Diesel Engines',
      manufacturerName: 'Not yet verified',
      modelName: 'Not yet verified',
      technicalCategory: 'Marine Propulsion',
      issueTitle: 'Request for OEM training referral for graduate engineers (Demo)',
      description:
        'Looking for verified manufacturer or accredited training providers offering medium-speed marine diesel familiarisation workshops in Mombasa.',
      preferredContact: 'Email',
      status: TechnicalAssistanceStatus.SUBMITTED,
      resolutionNotes: null,
    },
    {
      id: 'seed-tar-3',
      machineryId: 'seed-mach-b8',
      requesterId: 'seed-user-cand-2',
      liaisonId: 'seed-liaison-3',
      machineryName: 'Self-Cleaning Disc-Stack Centrifugal Fuel Oil Purifier',
      manufacturerName: 'Not yet verified',
      modelName: 'Not yet verified',
      technicalCategory: 'Fuel & Lube Conditioning',
      issueTitle: 'Gravity disc selection educational guide for marine fuels (Demo)',
      description:
        'Requesting verified educational chart principles explaining how fuel density and temperature shift gravity disc sizing during HFO/MGO switchovers.',
      preferredContact: 'In-app Notification',
      status: TechnicalAssistanceStatus.UNDER_REVIEW,
      resolutionNotes: 'Assigned to Pwani Instrumentation specialist for general educational response.',
    },
    {
      id: 'seed-tar-4',
      machineryId: 'seed-mach-d6',
      requesterId: 'seed-user-emp-2',
      liaisonId: 'seed-liaison-2',
      machineryName: 'Electro-Hydraulic Four-Ram / Rotary-Vane Steering Gear System',
      manufacturerName: 'Not yet verified',
      modelName: 'Not yet verified',
      technicalCategory: 'Vessel Manoeuvring & Safety',
      issueTitle: 'SOLAS Ch. II-1 steering test checklist format for dry-dock trials (Demo)',
      description:
        'Coordinating authorised workshop sign-off templates for pre-sea emergency steering change-over tests at our Mombasa repair berth.',
      preferredContact: 'Email / Phone',
      status: TechnicalAssistanceStatus.RESOLVED,
      resolutionNotes: 'Provided public SOLAS Chapter V Regulation 26 test checklist reference under supervisor sign-off.',
    },
    {
      id: 'seed-tar-5',
      machineryId: 'seed-mach-e7',
      requesterId: 'seed-user-emp-3',
      liaisonId: liaison.id,
      machineryName: 'Ship-to-Shore (STS) Container Gantry Drive & Spreader Hydraulic System',
      manufacturerName: 'Not yet verified',
      modelName: 'Not yet verified',
      technicalCategory: 'Port & Container Terminals',
      issueTitle: 'Authorised NDT workshop referral for spreader twistlocks (Demo)',
      description:
        'Seeking accredited Mombasa NDT inspection partner to certify scheduled dye-penetrant tests on container spreader twistlocks.',
      preferredContact: 'Email',
      status: TechnicalAssistanceStatus.ASSIGNED,
      resolutionNotes: 'Routed to authorised port equipment liaison.',
    },
    {
      id: 'seed-tar-6',
      machineryId: 'seed-mach-b7',
      requesterId: 'seed-user-cand-6',
      liaisonId: null,
      machineryName: 'Two-Stage 30-Bar Water-Cooled Starting Air Compressor',
      manufacturerName: 'Not yet verified',
      modelName: 'Not yet verified',
      technicalCategory: 'Compressed Air Systems',
      issueTitle: 'Recommended air compressor valve maintenance training workshop (Demo)',
      description:
        'Looking for supervised hands-on workshop sessions covering concentric valve inspection and intercooler cleaning safety.',
      preferredContact: 'In-app / Email',
      status: TechnicalAssistanceStatus.SUBMITTED,
      resolutionNotes: null,
    },
  ];

  for (const req of assistanceRequestsSeed) {
    await prisma.technicalAssistanceRequest.upsert({
      where: { id: req.id },
      update: {},
      create: req,
    });
  }
}

