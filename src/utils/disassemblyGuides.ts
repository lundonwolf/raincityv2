export type DisassemblyDifficulty = 'beginner' | 'intermediate' | 'advanced';

export type DisassemblyComponentCategory =
  | 'deck-battery'
  | 'controller'
  | 'motor-tire'
  | 'stem-console'
  | 'brakes-fender';

export interface DisassemblyStep {
  title: string;
  detail: string;
  tip?: string;
  caution?: string;
}

export interface DisassemblySubsystemSection {
  id: string;
  title: string;
  component: DisassemblyComponentCategory;
  durationLabel: string;
  steps: DisassemblyStep[];
}

export interface DisassemblySourceRef {
  label: string;
  note: string;
}

export interface DisassemblyGuideRecord {
  id: string;
  slug: string;
  brand: string;
  modelFamily: string;
  models: string[];
  voltageClass: string;
  difficulty: DisassemblyDifficulty;
  estimatedMinutes: number;
  summary: string;
  safetyWarning: string;
  tools: string[];
  subsystems: DisassemblySubsystemSection[];
  reassemblyChecklist: string[];
  commonPitfalls: string[];
  sources: DisassemblySourceRef[];
  updatedAtLabel: string;
}

export const ALL_DISASSEMBLY_DIFFICULTIES: readonly DisassemblyDifficulty[] = [
  'beginner',
  'intermediate',
  'advanced',
];

export const DISASSEMBLY_DIFFICULTY_META: Record<
  DisassemblyDifficulty,
  { label: string; badgeClass: string }
> = {
  beginner: {
    label: 'Beginner',
    badgeClass:
      'bg-emerald-500/15 text-emerald-900 dark:text-emerald-200 border border-emerald-500/35',
  },
  intermediate: {
    label: 'Intermediate',
    badgeClass:
      'bg-amber-500/15 text-amber-900 dark:text-amber-200 border border-amber-500/35',
  },
  advanced: {
    label: 'Advanced',
    badgeClass:
      'bg-rose-500/15 text-rose-900 dark:text-rose-200 border border-rose-500/35',
  },
};

export const ALL_DISASSEMBLY_COMPONENTS: readonly DisassemblyComponentCategory[] = [
  'deck-battery',
  'controller',
  'motor-tire',
  'stem-console',
  'brakes-fender',
];

export const DISASSEMBLY_COMPONENT_META: Record<
  DisassemblyComponentCategory,
  { label: string; shortLabel: string }
> = {
  'deck-battery': { label: 'Deck & Battery', shortLabel: 'Deck / Battery' },
  controller: { label: 'Controller / ESC', shortLabel: 'Controller' },
  'motor-tire': { label: 'Motor Wheel & Tire', shortLabel: 'Motor / Tire' },
  'stem-console': { label: 'Stem & Console', shortLabel: 'Stem / Console' },
  'brakes-fender': { label: 'Brakes & Fender', shortLabel: 'Brakes / Fender' },
};

export const DISASSEMBLY_GUIDES_CATALOG: readonly DisassemblyGuideRecord[] = [
  {
    id: 'segway-ninebot-max-g30-g2',
    slug: 'segway-ninebot-max-g30-g2',
    brand: 'Segway Ninebot',
    modelFamily: 'Ninebot Max G30 / G30LP / G2',
    models: ['Max G30', 'Max G30P', 'Max G30LP', 'Max G2'],
    voltageClass: '36V',
    difficulty: 'intermediate',
    estimatedMinutes: 60,
    summary:
      'Complete teardown covering the 18-screw security Torx belly pan, internal controller and battery isolation, rear hub motor wheel removal, and tubeless/solid tire work. Max G2 adds front and rear suspension hardware around the fork and swingarm.',
    safetyWarning:
      'Power the scooter off completely before starting. As soon as the bottom deck plate is lifted, unplug the main XT30/XT60 battery lead before touching phase wires, the controller, or any metal brackets. Never puncture, pry against, or open the sealed lithium battery pack.',
    tools: [
      'T15 Security Torx (hollow-tip) bit & driver',
      'T20 Security Torx bit',
      'Metric hex keys (H3, H5)',
      'PH0 & PH1 Phillips screwdrivers',
      'Plastic pry tools / spudgers',
      'Needle-nose pliers',
      '18mm & 19mm open-end wrenches',
      'Rubber mallet & heavy-duty tire levers',
      'Valve core tool (for complete deflation)',
      'Blue Loctite 242 threadlocker',
    ],
    subsystems: [
      {
        id: 'max-deck',
        title: 'Deck Belly Plate Access',
        component: 'deck-battery',
        durationLabel: '10–15 min',
        steps: [
          {
            title: 'Protect the console and flip onto a padded mat',
            detail:
              'Fold the stem down and lay the scooter upside down on a soft towel or foam mat so the dashboard lens, throttle, and brake lever are not carrying the scooter’s weight.',
          },
          {
            title: 'Remove the 18× T15 Security Torx screws',
            detail:
              'Unscrew all 18 perimeter security Torx fasteners holding the bottom deck cover. Keep screws grouped on a magnetic tray because lengths vary slightly around the rear end and brackets.',
            tip: 'Push firmly straight down when loosening factory-installed Torx screws to avoid camming out the security pin.',
          },
          {
            title: 'Lift the plate and peel back the waterproof gasket gently',
            detail:
              'Ease a plastic pry tool under a corner edge to break suction without bending the aluminum plate or tearing the perimeter rubber seal.',
          },
          {
            title: 'Disconnect the main battery XT30/XT60 lead immediately',
            detail:
              'Pull the main battery discharge plug firmly by its plastic housing (never by the silicone wires) to isolate the entire electrical system. Also unplug the charge-port and BMS communication leads if removing the pack.',
            caution: 'Allow 20–30 seconds for controller capacitors to bleed down before unscrewing phase terminals.',
          },
        ],
      },
      {
        id: 'max-controller',
        title: 'Controller (ESC) Removal',
        component: 'controller',
        durationLabel: '15 min',
        steps: [
          {
            title: 'Photograph the phase wire order and harnesses',
            detail:
              'Take a sharp overhead photo showing the exact placement of the three thick motor phase wires (yellow, green, blue), the 5-pin Hall sensor plug, and the stem communication cable.',
          },
          {
            title: 'Disconnect motor phase, Hall sensor, and stem cables',
            detail:
              'Unplug the 5-pin Hall sensor connector and stem comm cable by pressing their locking tabs. Disconnect the three bolted or bullet-style phase wires carefully so terminals do not contact each other or the aluminum chassis.',
          },
          {
            title: 'Unbolt and slide out the controller housing',
            detail:
              'Remove the T15 Torx screws securing the potted controller bracket to the deck floor, then lift and slide the unit free. Note the orientation of any foam pads underneath.',
          },
        ],
      },
      {
        id: 'max-battery',
        title: 'Battery Pack Extraction',
        component: 'deck-battery',
        durationLabel: '10 min',
        steps: [
          {
            title: 'Verify all power and BMS leads are unplugged',
            detail:
              'Confirm the main discharge plug, built-in charger lead, and BMS data cable are disconnected and tucked out of the lifting path.',
          },
          {
            title: 'Remove the retaining rail screws (6–10 bolts)',
            detail:
              'Unbolt the side brackets holding the battery pack rigid inside the deck cavity. On G2 models, check for additional foam vibration shims.',
          },
          {
            title: 'Lift the heavy pack straight out evenly',
            detail:
              'Grip both ends firmly and lift clear of sharp threaded bosses. Never use metal screwdrivers to pry under the blue shrink wrap.',
          },
        ],
      },
      {
        id: 'max-rear-wheel',
        title: 'Rear Motor Wheel & Tire Service',
        component: 'motor-tire',
        durationLabel: '25–35 min',
        steps: [
          {
            title: 'Remove side decorative reflector caps',
            detail:
              'Use a plastic spudger to pop off the side cover plates on both rear fork arms (on G2, clear the rear shock covers as needed) to reveal the axle nuts.',
          },
          {
            title: 'Free the motor cable and rubber grommet',
            detail:
              'With the deck open and phase/Hall connectors unplugged, snip any retaining zip ties, pull the rubber waterproofing sleeve clear of the frame slot, and guide the cable toward the wheel.',
          },
          {
            title: 'Remove 18mm axle nuts and drop the wheel',
            detail:
              'Loosen both 18mm axle nuts evenly. Record the orientation of the anti-rotation keyed washers before sliding the hub motor straight out of the rear dropouts.',
          },
          {
            title: 'Deflate completely before prying the tire',
            detail:
              'Remove the valve core to release all air pressure. Break the tire bead inward all around the rim, then use heavy-duty tire levers in small increments to roll the bead off without gouging the rim flange.',
            tip: 'If installing a solid/honeycomb replacement tire, warm it in hot water for 10–15 minutes and lubricate the rim flange with soapy water first.',
          },
        ],
      },
    ],
    reassemblyChecklist: [
      'Route motor phase wires and Hall cable flat against internal channels, away from sharp plate edges and screw posts.',
      'Seat the deck waterproof rubber gasket evenly before lowering the belly pan.',
      'Install all 18× T15 deck screws finger-tight first, then snug down in a criss-cross pattern.',
      'Apply a small drop of Blue Loctite 242 to rear axle nuts, structural suspension bolts (G2), and stem clamp fasteners.',
      'Spin-test the rear wheel elevated off the ground to verify smooth rotation, regen/brake cut-off, and no error codes before riding.',
    ],
    commonPitfalls: [
      'Using a standard T15 bit instead of a hollow-tip T15 Security Torx bit, stripping the bolt heads.',
      'Forgetting the internal keyed anti-rotation washer orientation on the rear hub axle.',
      'Pinching the perimeter deck seal or thin BMS ribbon lead when closing the bottom plate.',
      'Ordering G30-only fork/fender hardware for a Max G2 without accounting for G2 suspension mounts.',
    ],
    sources: [
      { label: 'iFixit Segway Ninebot Max Teardowns', note: 'Screw counts, Torx sizing, and battery/controller access notes' },
      { label: 'Segway Ninebot Service Documentation & Manuals+', note: 'Deck waterproof gasket & G30/G2 structural layout' },
      { label: 'Rain City Scooter Workshop Benchmarks', note: 'Seattle wet-weather sealing and fastener prep' },
    ],
    updatedAtLabel: 'Dec 2026',
  },
  {
    id: 'xiaomi-m365-pro-2',
    slug: 'xiaomi-m365-pro-2',
    brand: 'Xiaomi',
    modelFamily: 'Xiaomi M365 / 1S / Pro / Pro 2',
    models: ['Mi M365', 'M365 Pro', 'Mi 1S', 'Mi Pro 2', 'Mi Essential'],
    voltageClass: '36V',
    difficulty: 'intermediate',
    estimatedMinutes: 55,
    summary:
      'Step-by-step teardown for Xiaomi’s front-wheel-drive commuter chassis covering rear fender taillight wiring, rear/front wheel removal, deck belly access, controller ESC extraction, and 36V lithium battery pack handling.',
    safetyWarning:
      'Disconnect the battery’s main discharge plug and charging harness immediately after opening the belly pan. Xiaomi decks sit close to the wheel spray zone—dry all mud and grit away before lifting seals, and never short-circuit or puncture the battery shrink wrap.',
    tools: [
      'Metric hex / Allen keys (2mm, 2.5mm, 3mm, 4mm, 5mm)',
      'T10 & T15 Torx bits (check for security pins)',
      'PH0 & PH2 Phillips screwdrivers',
      'Plastic pry tools / spudgers',
      'Needle-nose pliers',
      '18mm wrench for front motor axle nuts',
      'Heavy-duty tire levers & valve core tool',
      'Optional heat gun / hair dryer for seals & adhesive caps',
    ],
    subsystems: [
      {
        id: 'm365-fender-rear',
        title: 'Rear Fender & Taillight Disassembly',
        component: 'brakes-fender',
        durationLabel: '10 min',
        steps: [
          {
            title: 'Remove the rear fender LED cover and unplug the taillight',
            detail:
              'Unscrew the small Phillips screws securing the taillight cover underneath the rear fender edge. Gently unplug the 2-pin taillight harness so the wire can feed freely.',
          },
          {
            title: 'Peel rubber screw caps on the rear fork inner sides',
            detail:
              'Lift the protective rubber stickers/plugs with a plastic pick (warm gently if stubborn) and remove the 4mm hex fender mounting bolts.',
          },
          {
            title: 'Feed the taillight cable cleanly through the channel',
            detail:
              'Lift the fender clear while guiding the taillight connector straight through its frame slot so the thin insulation is not torn.',
          },
        ],
      },
      {
        id: 'm365-wheels',
        title: 'Front Motor Wheel & Rear Tire Removal',
        component: 'motor-tire',
        durationLabel: '20–30 min',
        steps: [
          {
            title: 'Remove rear wheel covers and 18mm axle hardware',
            detail:
              'Pry off the plastic fork covers (remove hidden Torx/hex screws first). Undo the 18mm axle nuts and safety washers, drop the wheel, deflate completely via the valve core, and lever the tire free.',
          },
          {
            title: 'Unplug the front motor cable cleanly',
            detail:
              'On the front fork, remove the decorative side caps, cut any zip ties on the left leg, unscrew the rubber sleeve, and separate the waterproof multi-pin motor plug. Note the molded alignment arrows before pulling straight apart.',
          },
          {
            title: 'Drop the front hub motor wheel',
            detail:
              'Loosen the front axle nuts, pull the safety washers and spacers straight off (keep left vs. right separated), and guide the front hub wheel straight down out of the fork.',
            caution: 'Never pry a tire lever against the motor cable entry side of the axle.',
          },
        ],
      },
      {
        id: 'm365-controller',
        title: 'Deck Belly Plate & Controller (ESC) Removal',
        component: 'controller',
        durationLabel: '15 min',
        steps: [
          {
            title: 'Open the perimeter bottom plate screws',
            detail:
              'Flip the scooter onto a padded surface. Remove the T10/T15 Torx bottom-plate screws and peel back the foam/rubber perimeter gasket gently.',
          },
          {
            title: 'Isolate battery power before touching the ESC',
            detail:
              'Unplug the XT30/XT60 battery lead first, then unplug the yellow/blue/green phase wires, the white Hall sensor connector, and the dashboard communication lead running up the stem neck.',
          },
          {
            title: 'Unbolt and slide the controller out toward the rear',
            detail:
              'Remove the controller mounting screws tucked near the front neck wall and ease the ESC board assembly backward out of the cavity.',
          },
        ],
      },
      {
        id: 'm365-battery',
        title: 'Battery Pack Extraction',
        component: 'deck-battery',
        durationLabel: '10 min',
        steps: [
          {
            title: 'Disconnect power and charge-port harnesses from the BMS',
            detail:
              'Verify both the discharge plug and the small charging-port plug are unclipped from the BMS end.',
          },
          {
            title: 'Unbolt retaining brackets and foam spacers',
            detail:
              'Remove the metal retaining tabs/brackets along the battery bay sides and note where anti-vibration foam strips sit.',
          },
          {
            title: 'Slide the 36V pack clear without snagging wrap',
            detail:
              'Lift the pack straight out slowly, keeping cell corners well clear of internal threaded screw bosses.',
            caution: 'If the blue wrap is torn or cells smell sweet/burnt or appear swollen, stop immediately and isolate the pack outdoors away from flammables.',
          },
        ],
      },
    ],
    reassemblyChecklist: [
      'Confirm waterproof alignment arrows match on the front motor multi-pin connector before pressing together.',
      'Reinstall the taillight cable clip beneath the rear fender so the tire never rubs the wire insulation.',
      'Seat the rubber deck gasket completely flat inside the channel before tightening bottom screws in a criss-cross pattern.',
      'Check brake disc alignment and front folding latch tension before a test ride.',
    ],
    commonPitfalls: [
      'Pulling the taillight wire blindly without unplugging the LED cover connector underneath the fender.',
      'Ripping the front fender/fork plastic covers by missing a concealed hex screw beneath the reflective sticker.',
      'Forgetting to deflate pneumatic tires completely before using tire levers, pinching a brand-new inner tube.',
      'Over-torquing small belly-pan screws into soft aluminum deck threads.',
    ],
    sources: [
      { label: 'iFixit Xiaomi Mi Electric Scooter M365 Guides', note: 'Fender, wheel, controller, and battery sequence' },
      { label: 'Manuals+ Xiaomi Pro 2 Reference', note: 'Fastener sizing and waterproof gasket layout' },
      { label: 'Community Teardown Archive', note: 'Pro / Pro 2 battery length & XT30 connector clearance tips' },
    ],
    updatedAtLabel: 'Dec 2026',
  },
  {
    id: 'niu-kqi2-kqi3-pro',
    slug: 'niu-kqi2-kqi3-pro',
    brand: 'NIU',
    modelFamily: 'NIU KQi2 Pro / KQi3 Pro',
    models: ['KQi2 Pro', 'KQi3 Sport', 'KQi3 Pro', 'KQi3 Max'],
    voltageClass: '48V',
    difficulty: 'intermediate',
    estimatedMinutes: 65,
    summary:
      'Detailed top-and-bottom split deck teardown for NIU’s commuter lineup. Unlike belly-only scooters, KQi2 and KQi3 access requires warming and peeling the top rubber mat plus separating front neck/charge-port harnesses before lifting the upper shell.',
    safetyWarning:
      'Unplug the charge port cable immediately when parting the front neck trim so it cannot rip loose. Disconnect the high-current battery discharge lead before unbolting the controller heatsink or touching BMS connectors.',
    tools: [
      'PH1 & PH2 Phillips screwdrivers',
      'Metric hex / Allen keys (#3, #4, M5)',
      'Security Allen / Torx bits (varies by sub-model revision)',
      'Plastic spudger & flexible opening card',
      'Hair dryer or low-heat heat gun',
      'Phone/camera for wiring reference photos',
      'Zip ties & silicone-safe gasket prep cloth',
    ],
    subsystems: [
      {
        id: 'niu-deck',
        title: 'Top & Bottom Split Deck Access',
        component: 'deck-battery',
        durationLabel: '20 min',
        steps: [
          {
            title: 'Warm the rubberized top grip mat gradually',
            detail:
              'Use a hair dryer or heat gun on low-medium setting along the top deck mat to soften the factory adhesive. Slide a plastic opening card slowly underneath to lift the mat without tearing or stretching it.',
            tip: 'Work in small sections so the rubber peels flat and retains usable backing adhesive for reassembly.',
          },
          {
            title: 'Remove top spine screws and bottom silver PH2 perimeter screws',
            detail:
              'With the mat peeled back, undo the exposed top spine screws. Flip the scooter carefully and remove all perimeter silver PH2 bottom belly screws, tracking any differing screw lengths.',
          },
          {
            title: 'Separate front neck/headlight trim and unplug charge port',
            detail:
              'Remove the front neck trim fasteners near the headlight housing. Lift the trim slightly and unplug the charge port cable BEFORE pulling the upper cover away.',
            caution: 'Yanking the deck cover before unplugging the charge harness can tear the solder joints off the port.',
          },
          {
            title: 'Remove stem-base rubber gasket and lift upper shell',
            detail:
              'Slip off the rubber waterproofing collar around the lower stem base, then lift the top plastic deck cover cleanly off the frame tub.',
          },
        ],
      },
      {
        id: 'niu-controller',
        title: 'Controller & Heatsink Removal',
        component: 'controller',
        durationLabel: '15 min',
        steps: [
          {
            title: 'Photograph every plug orientation',
            detail:
              'Capture clear photos of the yellow/green/blue phase wires, 5-pin Hall sensor connector, dashboard data line, lighting leads, and battery input connector.',
          },
          {
            title: 'Disconnect power first, then signal harnesses',
            detail:
              'Pull the main battery power plug first. Unclip phase wires, Hall sensor, and dashboard cables straight out by their molded housings.',
          },
          {
            title: 'Unbolt controller/heatsink mounting screws',
            detail:
              'Undo the M5 hex socket bolts anchoring the aluminum controller/heatsink assembly to the frame floor and lift it out cleanly.',
          },
        ],
      },
      {
        id: 'niu-battery',
        title: '48V Battery Pack Extraction',
        component: 'deck-battery',
        durationLabel: '10 min',
        steps: [
          {
            title: 'Remove the protective shield and retaining brackets',
            detail:
              'Unscrew the metal shield or hold-down cross-brackets protecting the battery bay.',
          },
          {
            title: 'Unplug high-current discharge and BMS balance harness',
            detail:
              'Disconnect both the thick discharge connector and the multi-pin BMS balance/comm harness before moving the pack.',
          },
          {
            title: 'Ease the pack upward out of vibration foam',
            detail:
              'KQi batteries sit snugly against vibration foam strips. Rock gently with both hands straight upward—do not pull on the outer shrink wrap or wire leads.',
          },
        ],
      },
      {
        id: 'niu-stem',
        title: 'Handlebar Display & Stem Removal',
        component: 'stem-console',
        durationLabel: '15–20 min',
        steps: [
          {
            title: 'Remove display cover underside screws',
            detail:
              'Back out the underside screws on the integrated handlebar display housing and ease the cover free to reach the throttle, brake, and display plugs.',
          },
          {
            title: 'Unplug display harness and neck data cable loop',
            detail:
              'Disconnect the upper display/throttle connectors and open the lower neck access to unplug the coiled data cable loop.',
          },
          {
            title: 'Loosen folding hinge/fork clamp hex pinch bolts',
            detail:
              'Back out the folding hinge clamp pinch bolts evenly and lift the stem tube vertically while feeding the internal harness gently through the bore.',
          },
        ],
      },
    ],
    reassemblyChecklist: [
      'Reconnect the charge port harness BEFORE snapping the front neck trim flush.',
      'Confirm the stem-base rubber waterproofing collar and deck perimeter gaskets seat completely flat without folds.',
      'Tighten deck perimeter screws evenly in a criss-cross/star pattern to prevent plastic shell warping.',
      'Re-press the warmed grip tape mat from the center outward to eliminate trapped air bubbles.',
      'Check folding latch engagement, headlight, horn, and dashboard error-free boot before test riding.',
    ],
    commonPitfalls: [
      'Using excessive heat on the rubber grip mat, permanently stretching or melting the top tread.',
      'Snapping the short charge port cable while lifting the top deck shell.',
      'Forgetting the rubber gasket around the base of the stem collar during wet-weather reassembly.',
      'Mixing long and short neck screws into blind plastic bosses.',
    ],
    sources: [
      { label: 'NIU KQi2 / KQi3 Service & Manuals+ Documentation', note: 'Top/bottom deck fastener sequence and harness layout' },
      { label: 'Community Teardown Guides (KQi3 Pro / Max)', note: 'Grip mat heating, M5 heatsink bolts, and charge-port clearance' },
    ],
    updatedAtLabel: 'Dec 2026',
  },
  {
    id: 'apollo-ghost-phantom-kaabo-mantis',
    slug: 'apollo-ghost-phantom-kaabo-mantis',
    brand: 'Apollo / Kaabo',
    modelFamily: 'Apollo Ghost / Phantom & Kaabo Mantis',
    models: ['Apollo Ghost', 'Apollo Phantom V2/V3', 'Apollo City', 'Kaabo Mantis 8/10', 'Mantis King GT'],
    voltageClass: '48V – 60V',
    difficulty: 'advanced',
    estimatedMinutes: 90,
    summary:
      'High-performance dual-motor teardown covering elevated deck plate access, dual-controller isolation & thermal paste servicing, heavy battery pack removal, and hydraulic brake caliper/pad service (Zoom, Nutt, and Logan systems).',
    safetyWarning:
      'Remove the NFC card or ignition key and power down completely. Dual-motor 52V–60V systems store dangerous arc energy: unplug the main XT60/XT90 battery lead immediately upon lifting the deck. On hydraulic brakes, NEVER squeeze the brake lever while the caliper is off the rotor.',
    tools: [
      'Metric hex keys (2.5mm, 3mm, 4mm, 5mm)',
      'Security Torx bits (newer deck/throttle revisions)',
      'Phillips & flathead screwdrivers',
      'Open-end / adjustable wrenches',
      'Needle-nose pliers & wire cutters',
      'Digital multimeter (for voltage verification)',
      'Electrical tape, heat shrink & zip ties',
      'Optional RTV silicone gasket maker & anti-seize',
      'Thermal paste/pads (for dual controllers)',
      'Mineral oil or DOT bleed kit (matches caliper spec)',
    ],
    subsystems: [
      {
        id: 'perf-deck',
        title: 'Elevated Deck Plate Access',
        component: 'deck-battery',
        durationLabel: '15–20 min',
        steps: [
          {
            title: 'Elevate securely on a workbench or repair stool',
            detail:
              'Place the scooter flat on a sturdy bench with wheels elevated off the ground. Fold the stem down off the edge safely so there is zero risk of tipping during bolt removal.',
          },
          {
            title: 'Clear kickstand/side armor rails and remove 3mm hex screws',
            detail:
              'Remove any side trim rails or kickstand bolts blocking the deck lid. Back out the 3mm hex perimeter screws carefully—track differing lengths in a labeled tray.',
          },
          {
            title: 'Lift gently while watching for lighting wires',
            detail:
              'Break the seal gently with a plastic pry bar. Pause before lifting fully: side LED strips or deck accent lights often tether straight to the cover plate or grommets.',
          },
          {
            title: 'Disconnect main XT60/XT90 battery discharge leads',
            detail:
              'Note internal layout: Mantis and Ghost generally mount dual controllers rear/mid; Phantom houses a central pack flanked by rear controller cavities. Unplug the main battery lead first.',
            caution: 'Verify zero voltage at controller input terminals before unbolting phase wires.',
          },
        ],
      },
      {
        id: 'perf-controllers',
        title: 'Dual Controller Servicing',
        component: 'controller',
        durationLabel: '25 min',
        steps: [
          {
            title: 'Label front (A) vs. rear (B) harnesses and photograph everything',
            detail:
              'Take close-up photos of both controllers before unplugging anything. Mark Front vs. Rear motor plugs, Hall connectors, throttle/display leads, brake cut-off sensors, and phase wires (bullet or MT60/XT).',
          },
          {
            title: 'Unplug harnesses straight by their connector bodies',
            detail:
              'Disconnect yellow/green/blue phase wires, Hall sensors, lighting module, and display bus. Wrap loose battery/phase ends with electrical tape temporarily to prevent accidental contact.',
          },
          {
            title: 'Unbolt from aluminum heatsink floor & refresh thermal compound',
            detail:
              'Remove the mounting screws pressing each controller flat against the aluminum chassis. Clean dry factory paste with isopropyl alcohol and apply a thin fresh coat of thermal paste or new pad on reassembly.',
          },
        ],
      },
      {
        id: 'perf-battery',
        title: 'High-Capacity Battery Pack Isolation',
        component: 'deck-battery',
        durationLabel: '15 min',
        steps: [
          {
            title: 'Isolate both discharge XT and charging port leads',
            detail:
              'Verify every discharge plug and both dual charging port leads are completely disconnected from controllers and deck sockets.',
          },
          {
            title: 'Remove metal cross-bars, retaining blocks, and straps',
            detail:
              'Undo the hold-down plates clamping the heavy 52V/60V battery against shifting under hard braking.',
          },
          {
            title: 'Lift pack vertically without stressing BMS wires',
            detail:
              'Use both hands evenly to clear the deck cavity walls. Protect the lower wrap from deck screw points and never pry directly against lithium cells.',
          },
        ],
      },
      {
        id: 'perf-hydro-brakes',
        title: 'Hydraulic Brake Caliper & Pad Service (Zoom / Nutt / Logan)',
        component: 'brakes-fender',
        durationLabel: '20–30 min',
        steps: [
          {
            title: 'Remove caliper mounting bolts (5mm hex)',
            detail:
              'Undo the two 5mm hex bolts anchoring the hydraulic caliper to the swingarm adapter bracket and lift the caliper cleanly off the 160mm rotor.',
            caution: 'NEVER squeeze the brake lever while the rotor is out—pistons can pop out or seize tightly shut.',
          },
          {
            title: 'Swap worn brake pads and reset pistons flat',
            detail:
              'Pull the cotter pin or unscrew the threaded retaining pin, slide the worn pads and spreader spring out together, and press the hydraulic pistons back flat evenly using a clean plastic tire lever or pad spreader before dropping new pads in.',
          },
          {
            title: 'Only open compression/olive nuts if replacing lines',
            detail:
              'Leave the hydraulic line sealed unless replacing a leaking hose or lever. Opening the compression/olive nut requires replacing the olive/barb and performing a full brake bleed (check lever cap for Mineral Oil vs. DOT fluid specification).',
          },
        ],
      },
    ],
    reassemblyChecklist: [
      'Zip-tie dual controller harnesses tightly against internal walls so nothing pinches under the deck plate or side armor.',
      'Inspect the deck seal and apply a thin, even bead of RTV silicone only if water ingress or a torn gasket is found.',
      'Torque 3mm hex deck bolts in a criss-cross pattern without over-tightening into soft aluminum threads.',
      'Center hydraulic calipers over rotors (squeeze lever gently while tightening mount bolts) and verify crisp lever firmness.',
      'Perform an elevated bench spin-test: verify front/rear motor spin direction, brake cut-off sensors, lights, and horn before touching pavement.',
    ],
    commonPitfalls: [
      'Swapping front and rear controller Hall sensor connectors, causing erratic stutter or reverse wheel spin.',
      'Mixing Mineral Oil and DOT brake fluid—destroying hydraulic caliper seals within days.',
      'Squeezing the brake lever with the rotor removed, locking pistons closed.',
      'Shearing soft 3mm hex heads on deck screws using worn ball-end Allen keys.',
    ],
    sources: [
      { label: 'Apollo Official Service Library & Manuals', note: 'Ghost/Phantom deck layout and dual-controller wiring' },
      { label: 'Kaabo Mantis Technical Reference & Community Archive', note: 'Controller thermal paste and Zoom/Nutt brake service' },
      { label: 'Rain City Scooter Bench Notes', note: 'RTV weatherproofing and hydraulic caliper bleed safety' },
    ],
    updatedAtLabel: 'Dec 2026',
  },
  {
    id: 'dualtron-victor-vsett-10-plus',
    slug: 'dualtron-victor-vsett-10-plus',
    brand: 'Dualtron / VSETT',
    modelFamily: 'Dualtron Victor & VSETT 10+',
    models: ['Dualtron Victor', 'Dualtron Victor Luxury', 'VSETT 10+', 'VSETT 10+R', 'VSETT 9+'],
    voltageClass: '60V',
    difficulty: 'advanced',
    estimatedMinutes: 80,
    summary:
      'High-voltage 60V teardown focused on dual-controller deck access, motor cable routing through deck grommets, and safe split-rim hub motor tire/tube replacement (with mandatory full deflation first).',
    safetyWarning:
      '60V battery packs can deliver severe electrical arcs—disconnect the main battery harness before touching internal wiring. CRITICAL: Always remove the valve core and deflate the tire 100% before loosening ANY split-rim bolts. Unbolting a pressurized split rim can shear bolts and eject metal halves violently.',
    tools: [
      'Metric hex / Allen key set (2.5mm, 3mm, 4mm, 5mm, 6mm)',
      'Socket set & wrenches (18mm or 21mm deep socket for axle nuts)',
      'Torque wrench (for structural bolts and rim halves)',
      'Valve core removal tool (mandatory for deflation)',
      'Plastic tire spoons / pry bars',
      'Wire cutters & heavy-duty zip ties',
      'Blue Loctite 242 threadlocker',
      'Isopropyl alcohol & clean rags',
    ],
    subsystems: [
      {
        id: 'dv-deck-controllers',
        title: '60V Deck & Dual-Controller Removal',
        component: 'controller',
        durationLabel: '25 min',
        steps: [
          {
            title: 'Place scooter securely on an elevated stand',
            detail:
              'Raise both wheels clear of the workbench. Remove the perimeter deck screws evenly and lift the cover gently while preserving waterproof silicone seals or gaskets.',
          },
          {
            title: 'Disconnect the main 60V battery harness FIRST',
            detail:
              'Pull the primary discharge connector completely free before manipulating any phase wires, sensors, or power switches.',
          },
          {
            title: 'Photograph connections and unbolt controllers',
            detail:
              'Take clear reference photos of both controllers (phase wires, Hall sensors, throttle lines, ignition switches). Unbolt them from the chassis floor, clean old thermal paste with isopropyl alcohol, and plan fresh compound for reassembly.',
          },
          {
            title: 'Free motor cables through deck grommets for wheel removal',
            detail:
              'If pulling a full motor wheel off the swingarm, unplug that wheel’s phase/Hall connectors inside the deck, loosen the side/rear rubber grommets and cable clamps, and feed the cable gently outward.',
          },
        ],
      },
      {
        id: 'dv-split-rim',
        title: 'Split-Rim Tire & Inner Tube Replacement',
        component: 'motor-tire',
        durationLabel: '30–40 min',
        steps: [
          {
            title: 'Remove valve core and verify 0 PSI',
            detail:
              'Use a valve core tool to let 100% of air pressure escape. Squeeze the tire sidewalls flat to verify zero residual pressure before touching a single rim bolt.',
            caution: 'NEVER loosen split-rim hub bolts while the tire holds air pressure.',
          },
          {
            title: 'Remove wheel axle nuts and safety washers',
            detail:
              'Using an 18mm or 21mm deep socket, loosen the axle nuts, note keyed washer orientation, and slide the hub wheel clear of the swingarm and brake caliper.',
          },
          {
            title: 'Unscrew split-rim flange bolts in a star pattern',
            detail:
              'Loosen the ring of perimeter bolts evenly in a cross/star pattern, then separate the two rim halves gently so you do not bend the motor phase cable side.',
          },
          {
            title: 'Inspect carcass, install tube slightly inflated, and bolt together',
            detail:
              'Sweep inside the tire for hidden glass, wire, or thorns. Slip a fresh inner tube inside with a light puff of air so it cannot fold, align the valve stem through the rim cutout, sandwich the second half flat, and tighten bolts evenly in a star pattern.',
            tip: 'Check all around both rim lips before inflating so no edge of the inner tube is pinched between the halves.',
          },
          {
            title: 'Staged inflation test (10–15 PSI → 45–50 PSI)',
            detail:
              'Inflate slowly to 10–15 PSI first to verify even bead seating all the way around, then fill to sidewall spec (commonly 45–50 PSI for 10-inch performance tires).',
          },
        ],
      },
    ],
    reassemblyChecklist: [
      'Apply Blue Loctite 242 to axle nuts, swingarm fasteners, and brake rotor bolts.',
      'Reapply a thin, even layer of fresh thermal paste underneath controllers seated against the aluminum deck floor.',
      'Verify split-rim bolts are evenly snug in a star pattern without stripping alloy threads.',
      'Bench-test front and rear motors, lights, electronic brake cut-off, and mechanical/hydraulic calipers before riding.',
    ],
    commonPitfalls: [
      'Opening split-rim bolts on a pressurized tire—a severe bolt-shear safety hazard.',
      'Pinching a new inner tube between the two alloy rim halves on reassembly.',
      'Forgetting to clear dry grit/glass embedded inside the outer tire casing, causing an immediate repeat flat.',
      'Reinstalling controllers dry without fresh thermal paste, risking overheating on long climbs.',
    ],
    sources: [
      { label: 'Manuals+ Dualtron & VSETT Reference Guides', note: 'Split-rim safety procedure and 60V controller architecture' },
      { label: 'Minimotors / VSETT Community Workshop Notes', note: 'Star-pattern rim torque, deep socket sizes, and tire pressure guidance' },
    ],
    updatedAtLabel: 'Dec 2026',
  },
  {
    id: 'gotrax-gxl-v2-g4',
    slug: 'gotrax-gxl-v2-g4',
    brand: 'Gotrax',
    modelFamily: 'Gotrax GXL V2 / G4',
    models: ['GXL V2', 'XR Ultra', 'Apex', 'Gotrax G4'],
    voltageClass: '36V',
    difficulty: 'beginner',
    estimatedMinutes: 45,
    summary:
      'Essential teardown covering Gotrax’s two main layouts: the classic stem-mounted cylindrical battery (GXL V2) versus the deck-mounted battery and controller (G4), plus console/dashboard, throttle, and folding latch disassembly.',
    safetyWarning:
      'Power down before opening the console or battery compartment. Pull waterproof Julet connectors straight apart by their molded plastic collars—never yank on the thin colored wires. Apply caution sliding wires through hollow stem tubes to avoid chafing insulation on sharp metal edges.',
    tools: [
      'Metric Allen / hex wrench set (3mm, 4mm, 5mm)',
      'Small & medium Phillips screwdrivers',
      'Needle-nose pliers',
      'Wire cutters & zip ties',
      'Optional digital multimeter (for voltage diagnosis)',
      'Hair dryer / heat gun (for stubborn factory threadlocker)',
    ],
    subsystems: [
      {
        id: 'gotrax-console',
        title: 'Console & Dashboard Housing',
        component: 'stem-console',
        durationLabel: '10 min',
        steps: [
          {
            title: 'Remove underside/rear console casing screws',
            detail:
              'With power off, locate the small Phillips or hex screws behind and underneath the plastic console housing and lift the faceplate gently apart.',
          },
          {
            title: 'Photograph wire colors and unplug Julet/bullet connectors',
            detail:
              'Snap a photo of each color-coded multi-pin connector before pulling straight apart by the connector collars.',
          },
          {
            title: 'Unbolt throttle or brake clamps if swapping console',
            detail:
              'Use a 3mm or 4mm hex key to slide the thumb throttle and brake lever clamps free from the handlebar tube.',
          },
        ],
      },
      {
        id: 'gotrax-stem',
        title: 'Handlebar Stem & Folding Hook',
        component: 'stem-console',
        durationLabel: '15 min',
        steps: [
          {
            title: 'Disconnect upper console first',
            detail:
              'Follow the console steps above so upper wires hang freely without tension before unbolting the stem tube.',
          },
          {
            title: 'Remove folding hook mount screws (GXL V2)',
            detail:
              'On GXL V2 models, remove the screws securing the front folding hook/latch that anchor the console base into the top of the stem.',
          },
          {
            title: 'Loosen lower hinge alignment/pivot bolts',
            detail:
              'If separating the entire stem from the deck, remove the heavy-duty pivot hex bolts at the base hinge while guiding internal connectors gently clear of sharp cutout edges.',
          },
        ],
      },
      {
        id: 'gotrax-battery',
        title: 'Battery Removal (GXL V2 Stem vs. G4 Deck)',
        component: 'deck-battery',
        durationLabel: '10–15 min',
        steps: [
          {
            title: 'GXL V2 (Stem-Mounted Cylindrical Pack)',
            detail:
              'After removing the console and upper folding hook screws, unplug the upper battery harness from the console/controller, then slide the long cylindrical 36V pack straight upward out of the hollow handlebar stem tube.',
          },
          {
            title: 'G4 (Deck-Mounted Pack)',
            detail:
              'Flip the scooter onto a mat, unscrew the bottom deck belly plate screws, preserve the rubber water-resistance gasket, unplug the main XT30/XT60 discharge lead plus charging harness, unscrew the floor hold-down brackets, and lift the pack straight up.',
          },
        ],
      },
      {
        id: 'gotrax-controller',
        title: 'Controller Access & Swap',
        component: 'controller',
        durationLabel: '10 min',
        steps: [
          {
            title: 'Locate controller by sub-model',
            detail:
              'On GXL V2, the controller sits snugly inside the lower stem/neck area; on G4, it resides inside the lower floor deck beside the battery.',
          },
          {
            title: 'Photo harness, unplug connectors, and unbolt housing',
            detail:
              'Disconnect power input first, then thick yellow/green/blue motor phase wires, 5-pin Hall sensor plug, and throttle/display harness. Undo mounting screws and slide the controller box free.',
          },
        ],
      },
    ],
    reassemblyChecklist: [
      'Confirm every rubber waterproofing gasket around the deck plate or console housing sits completely flat before snugging fasteners.',
      'Check that no internal harnesses are pinched between aluminum tubes and plastic covers.',
      'Add a drop of Blue Loctite 242 to folding hinge pivot bolts and wheel axle fasteners.',
      'Verify display boot, headlight, thumb throttle response, and brake tension before riding.',
    ],
    commonPitfalls: [
      'Ordering a deck-mounted G4 battery/controller for a stem-battery GXL V2 frame (or vice versa).',
      'Shearing thin console wires against the inside lip of the stem cutout while pulling connectors upward.',
      'Pulling tight multi-pin Julet plugs by the wire bundle instead of gripping the molded collars.',
    ],
    sources: [
      { label: 'iFixit Gotrax GXL V2 Console & Stem Guides', note: 'Upper folding hook fastener layout and battery extraction' },
      { label: 'Gotrax G4 Community Repair Notes', note: 'Deck-mounted battery/controller orientation and XT connectors' },
    ],
    updatedAtLabel: 'Dec 2026',
  },
  {
    id: 'hiboy-s2-s2-pro',
    slug: 'hiboy-s2-s2-pro',
    brand: 'Hiboy',
    modelFamily: 'Hiboy S2 / S2 Pro',
    models: ['Hiboy S2', 'Hiboy S2 Pro', 'Hiboy S2R Plus'],
    voltageClass: '36V',
    difficulty: 'beginner',
    estimatedMinutes: 50,
    summary:
      'Practical guide to Hiboy’s popular commuter deck, silver box controller access, rear non-powered wheel removal, and the proven boiling-water method for swapping stubborn honeycomb solid rubber tires safely.',
    safetyWarning:
      'Power off and unplug the charger before removing the deck lid. When softening solid honeycomb tires in boiling water or with a heat gun, ALWAYS wear thick insulated work gloves to prevent severe burns and keep fingers clear of lever pinch points.',
    tools: [
      'Metric Allen / hex keys (2.5mm, 3mm, 4mm, 5mm)',
      'Phillips screwdriver',
      'Heavy-duty metal tire levers / pry spoons',
      'Large pot for boiling water (or heat gun)',
      'Dish soap & warm water spray solution',
      'Thick insulated work gloves (burn protection)',
      'Needle-nose pliers & zip ties',
    ],
    subsystems: [
      {
        id: 'hiboy-deck-controller',
        title: 'Deck Plate & Controller Access',
        component: 'controller',
        durationLabel: '15 min',
        steps: [
          {
            title: 'Flip scooter and remove bottom perimeter bolts',
            detail:
              'Lay the scooter on a padded workbench. Use matching metric hex keys to remove every bolt lining the bottom deck lid. Keep bolts organized in case lengths vary near the neck.',
          },
          {
            title: 'Peel back the waterproof sealing gasket gently',
            detail:
              'Lift the deck lid carefully without tearing the rubber gasket or ripping factory silicone sealing beads.',
          },
          {
            title: 'Photograph and disconnect the silver controller box',
            detail:
              'Unplug the main battery lead first, then document and disconnect the thick color-matched motor phase wires and the multi-pin Julet connector running up the stem. Unbolt the controller mounting screws if replacing the unit.',
          },
        ],
      },
      {
        id: 'hiboy-rear-wheel',
        title: 'Rear Wheel & Disc Rotor Removal',
        component: 'motor-tire',
        durationLabel: '10 min',
        steps: [
          {
            title: 'Pop off plastic axle screw covers',
            detail:
              'Lift the decorative caps off both sides of the rear dual-suspension fork arms to expose the axle bolts.',
          },
          {
            title: 'Loosen axle bolts and note spacer order',
            detail:
              'Remove both axle nuts/bolts evenly (loosen the rear disc caliper alignment bolts slightly if extra clearance helps). Track the left vs. right spacers and washers carefully before sliding the wheel clear.',
          },
        ],
      },
      {
        id: 'hiboy-solid-tire',
        title: 'Honeycomb Solid Tire Swap (Boiling-Water Method)',
        component: 'motor-tire',
        durationLabel: '20–30 min',
        steps: [
          {
            title: 'Pry off the worn solid tire',
            detail:
              'Honeycomb solid tires contain no inner tube. Work heavy-duty metal tire levers underneath one bead edge progressively around the rim until the tire pulls clear (take care not to gouge the brake rotor).',
          },
          {
            title: 'Soften the replacement tire in boiling water (10–15 min)',
            detail:
              'Submerge the new solid honeycomb tire completely in a pot of boiling water for 10 to 15 minutes (or heat evenly with a heat gun) so the rubber expands and becomes pliable.',
            tip: 'Never use a dry tire—soapy water/dish soap around both the rim lip and inner tire channel cuts mounting effort dramatically.',
          },
          {
            title: 'Mount with thick gloves and incremental leverage',
            detail:
              'Wearing insulated gloves, hook one section of the softened tire onto the rim groove. Work metal tire spoons steadily around the circumference in small bites so the opposite edge stays locked in place.',
          },
          {
            title: 'Allow full cool-down before riding',
            detail:
              'Let the mounted tire cool back to room temperature so the rubber contracts tight into the rim channel before reinstalling and loading the wheel.',
          },
        ],
      },
    ],
    reassemblyChecklist: [
      'Confirm rear wheel spacers and washers match original left/right order and the disc rotor spins cleanly through the caliper.',
      'Reconnect all controller wires against your reference photo and tuck harnesses flat inside the bay so the lid cannot pinch them.',
      'Re-seat the rubber deck gasket tightly and snug bottom plate bolts evenly in a criss-cross pattern.',
      'Test throttle, e-brake, rear disc brake, headlight, and tail/deck lights before a road ride.',
    ],
    commonPitfalls: [
      'Trying to force a room-temperature honeycomb solid tire onto the rim without softening and lubrication.',
      'Forgetting insulated gloves when handling boiling-hot rubber.',
      'Bending the rear disc brake rotor while levering a stubborn solid tire off the rim.',
      'Reinstalling rear wheel spacers backward so the disc rotor scrapes the caliper body.',
    ],
    sources: [
      { label: 'Manuals+ Hiboy S2 / S2 Pro Specs', note: 'Dual rear suspension axle layout and deck hardware' },
      { label: 'Community Honeycomb Tire Guides', note: '10–15 minute boiling-water prep and dish-soap mounting technique' },
    ],
    updatedAtLabel: 'Dec 2026',
  },
];

export interface DisassemblyFilterOptions {
  brand?: string;
  difficulty?: DisassemblyDifficulty | 'all';
  component?: DisassemblyComponentCategory | 'all';
  query?: string;
}

export interface DisassemblyBrandStat {
  brand: string;
  guideCount: number;
}

export function getDisassemblyBrandStats(
  guides: readonly DisassemblyGuideRecord[],
): DisassemblyBrandStat[] {
  const counts = new Map<string, number>();
  for (const guide of guides) {
    counts.set(guide.brand, (counts.get(guide.brand) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([brand, guideCount]) => ({ brand, guideCount }))
    .sort((a, b) => {
      if (b.guideCount !== a.guideCount) return b.guideCount - a.guideCount;
      return a.brand.localeCompare(b.brand);
    });
}

export function getDisassemblyDifficultyCounts(
  guides: readonly DisassemblyGuideRecord[],
): Record<DisassemblyDifficulty | 'all', number> {
  const counts: Record<DisassemblyDifficulty | 'all', number> = {
    all: guides.length,
    beginner: 0,
    intermediate: 0,
    advanced: 0,
  };
  for (const guide of guides) {
    counts[guide.difficulty] += 1;
  }
  return counts;
}

export function getDisassemblyTotalStepCount(
  guides: readonly DisassemblyGuideRecord[],
): number {
  let total = 0;
  for (const guide of guides) {
    for (const sub of guide.subsystems) {
      total += sub.steps.length;
    }
  }
  return total;
}

export function filterDisassemblyGuides(
  guides: readonly DisassemblyGuideRecord[],
  options: DisassemblyFilterOptions = {},
): DisassemblyGuideRecord[] {
  const brand = options.brand ?? 'all';
  const difficulty = options.difficulty ?? 'all';
  const component = options.component ?? 'all';
  const cleanQuery = (options.query ?? '').trim().toLowerCase();

  return guides.filter((guide) => {
    if (brand !== 'all' && guide.brand !== brand) return false;
    if (difficulty !== 'all' && guide.difficulty !== difficulty) return false;
    if (
      component !== 'all' &&
      !guide.subsystems.some((section) => section.component === component)
    ) {
      return false;
    }
    if (!cleanQuery) return true;

    const haystack = [
      guide.brand,
      guide.modelFamily,
      guide.voltageClass,
      guide.difficulty,
      guide.summary,
      ...guide.models,
      ...guide.tools,
      ...guide.commonPitfalls,
      ...guide.subsystems.flatMap((section) => [
        section.title,
        DISASSEMBLY_COMPONENT_META[section.component].label,
        ...section.steps.flatMap((step) => [
          step.title,
          step.detail,
          step.tip ?? '',
          step.caution ?? '',
        ]),
      ]),
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(cleanQuery);
  });
}

export function formatDisassemblyGuidePlainText(guide: DisassemblyGuideRecord): string {
  const lines: string[] = [
    `${guide.modelFamily} — Disassembly Guide`,
    `Brand: ${guide.brand} | Voltage: ${guide.voltageClass} | Difficulty: ${DISASSEMBLY_DIFFICULTY_META[guide.difficulty].label} | Est. Time: ~${guide.estimatedMinutes} min`,
    `Models: ${guide.models.join(', ')}`,
    '',
    `SAFETY WARNING: ${guide.safetyWarning}`,
    '',
    'TOOLS REQUIRED:',
    ...guide.tools.map((tool) => `- ${tool}`),
  ];

  for (const section of guide.subsystems) {
    lines.push('', `${section.title.toUpperCase()} (${section.durationLabel}):`);
    section.steps.forEach((step, idx) => {
      lines.push(`${idx + 1}. ${step.title}: ${step.detail}`);
      if (step.tip) lines.push(`   Tip: ${step.tip}`);
      if (step.caution) lines.push(`   Caution: ${step.caution}`);
    });
  }

  lines.push('', 'REASSEMBLY CHECKLIST:');
  guide.reassemblyChecklist.forEach((item) => {
    lines.push(`[ ] ${item}`);
  });

  lines.push('', 'COMMON PITFALLS:');
  guide.commonPitfalls.forEach((item) => {
    lines.push(`- ${item}`);
  });

  return lines.join('\n');
}
