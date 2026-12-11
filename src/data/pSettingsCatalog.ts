export type PSettingRiskLevel = 'safe' | 'caution' | 'advanced';

export interface PSettingItem {
  code: string;
  name: string;
  range: string;
  defaultValue: string;
  meaning: string;
  risk: PSettingRiskLevel;
  note?: string;
}

export interface PSettingActivationProcedure {
  keyCombo: string;
  pinCode?: string;
  entrySteps: string[];
  navigationSteps: string[];
  saveExitSteps: string[];
  safetyWarning: string;
}

export interface PSettingModelProfile {
  id: string;
  brand: string;
  modelFamily: string;
  displayType: string;
  models: string[];
  summary: string;
  activationProcedure: PSettingActivationProcedure;
  settings: PSettingItem[];
  updatedAtLabel: string;
}

export const P_SETTINGS_CATALOG: readonly PSettingModelProfile[] = [
  // 1. QS-S4 / LT-01 TRIGGER DISPLAY (ZERO / APOLLO / KAABO MANTIS BASE / VARLA / FLUID)
  {
    id: 'qs-s4-trigger-platform',
    brand: 'Zero / Apollo / Fluid / Varla',
    modelFamily: 'QS-S4 & LT-01 Trigger Throttle Platform',
    displayType: 'QS-S4 / LT-01 Round-Back Trigger LCD',
    models: [
      'Zero 8 / 9 / 10 / 10X',
      'Apollo Explore / Ghost / Phantom V1',
      'Varla Eagle One (V1)',
      'FluidFreeRide Horizon / Mosquito',
      'Kaabo Mantis Base (QS-S4)',
      'Turbowheel Dart / Lightning',
    ],
    summary:
      'The most widely used performance-scooter trigger display. Controls voltage matching, wheel diameter, kick-start vs zero-start, cruise control, acceleration curve, and E-ABS regen braking.',
    activationProcedure: {
      keyCombo: 'Hold [Power] + [Mode] for 2–3 seconds',
      entrySteps: [
        'Turn the scooter ON and wait until the home speed screen stabilizes at 0.',
        'Press and hold both [Power] and [Mode] simultaneously for 2–3 seconds until the display switches to P01.',
      ],
      navigationSteps: [
        'Short-press [Power] to cycle forward through P01 → P20.',
        'Short-press [Mode] to change the numeric value of the currently shown P-code.',
      ],
      saveExitSteps: [
        'Press and hold [Power] + [Mode] for 2–3 seconds to save and exit, OR wait ~8 seconds without touching any button for auto-save.',
      ],
      safetyWarning:
        'Do NOT change P03 (Voltage), P06 (Wheel Size), or P07 (Motor Magnets) unless you know your exact pack and motor spec — wrong P03 values can cause false E06 shutdowns or battery over-discharge.',
    },
    settings: [
      {
        code: 'P01',
        name: 'Display Backlight Brightness',
        range: '1 – 3',
        defaultValue: '3',
        meaning: 'Sets screen backlight brightness (1 = dimmest for night rides, 3 = brightest daylight visibility).',
        risk: 'safe',
      },
      {
        code: 'P02',
        name: 'Speed & Distance Units',
        range: '0 = km/h · 1 = MPH',
        defaultValue: '1 (US)',
        meaning: 'Switches speedometer and odometer readout between kilometers and miles.',
        risk: 'safe',
      },
      {
        code: 'P03',
        name: 'Battery Pack System Voltage',
        range: '24 / 36 / 48 / 52 / 60 / 72',
        defaultValue: 'Model-specific (48V / 52V / 60V)',
        meaning: 'Tells the display and low-voltage monitor which nominal battery pack is installed.',
        risk: 'advanced',
        note: 'Setting P03 too low can over-discharge and damage your lithium battery; setting it too high triggers premature E06 cutoffs.',
      },
      {
        code: 'P04',
        name: 'Auto Power-Off Sleep Timer',
        range: '0 – 60 minutes (0 = never)',
        defaultValue: '5',
        meaning: 'Minutes of idle inactivity before the scooter powers down automatically to conserve battery.',
        risk: 'safe',
      },
      {
        code: 'P06',
        name: 'Wheel Diameter (Inches)',
        range: '5.0 – 15.0 (0.5 steps)',
        defaultValue: '10.0 (most 10" models)',
        meaning: 'Calibrates speedometer and odometer accuracy to your actual tire outer diameter.',
        risk: 'caution',
      },
      {
        code: 'P07',
        name: 'Motor Speed-Measuring Magnets',
        range: '1 – 100',
        defaultValue: '30 (common 10" hub)',
        meaning: 'Number of magnetic poles inside the hub motor used to compute wheel RPM and true speed.',
        risk: 'advanced',
        note: 'Match against GPS speed only if you swapped motors; stock factory value is usually 28 or 30.',
      },
      {
        code: 'P08',
        name: 'Power / Speed Output Limit (%)',
        range: '0 – 100%',
        defaultValue: '100',
        meaning: 'Caps maximum motor output percentage across all gears (useful for learners or extending range).',
        risk: 'safe',
      },
      {
        code: 'P09',
        name: 'Zero-Start vs Kick-to-Start',
        range: '0 = Zero-Start · 1 = Kick-Start',
        defaultValue: '1 (Kick-Start)',
        meaning: 'When set to 1, you must push off ~2 mph before the trigger activates. Set to 0 for instant takeoff from a standstill.',
        risk: 'caution',
        note: 'Zero-start (0) can lurch if you accidentally bump the trigger while walking the scooter.',
      },
      {
        code: 'P11',
        name: 'Electronic Brake (E-ABS / Regen) Strength',
        range: '0 (Off) – 5 (Strongest)',
        defaultValue: '2',
        meaning: 'Controls electronic regenerative braking bite when pulling a brake lever.',
        risk: 'caution',
        note: 'Keep at 1–2 on 100% charged rides down steep Seattle hills to prevent over-voltage MOSFET failure.',
      },
      {
        code: 'P12',
        name: 'Acceleration Launch Torque',
        range: '1 (Softest) – 5 (Snappiest)',
        defaultValue: '3',
        meaning: 'Adjusts initial off-the-line throttle ramp from gentle wet-road starts (1) to instant full punch (5).',
        risk: 'safe',
      },
      {
        code: 'P15',
        name: 'Controller Low-Voltage Cutoff (Select Versions)',
        range: 'Model-specific (e.g. 41.5V for 52V)',
        defaultValue: 'Factory locked',
        meaning: 'Lowest safe battery voltage before controller cuts drive to protect lithium cells.',
        risk: 'advanced',
      },
      {
        code: 'P16',
        name: 'Odometer Reset (Long-Hold Mode)',
        range: 'Hold [Mode] 5 sec on P16',
        defaultValue: 'Current ODO',
        meaning: 'Resets total accumulated odometer mileage back to 0 when held for 5+ seconds.',
        risk: 'caution',
      },
      {
        code: 'P17',
        name: 'Cruise Control Toggle',
        range: '0 = Off · 1 = On',
        defaultValue: '0',
        meaning: 'Automatically holds throttle speed after maintaining steady trigger position for ~5 seconds.',
        risk: 'safe',
      },
    ],
    updatedAtLabel: '2026-04-14',
  },

  // 2. DUALTRON / MINIMOTORS EY3 DISPLAY
  {
    id: 'dualtron-ey3-display',
    brand: 'Dualtron / Minimotors',
    modelFamily: 'Dualtron EY3 (Green/White Trigger LCD)',
    displayType: 'Minimotors EYE 3 (EY3) Trigger Display',
    models: [
      'Dualtron Mini',
      'Dualtron Eagle Pro',
      'Dualtron Victor / Luxury',
      'Dualtron Thunder 1 & 2',
      'Dualtron Achilleus',
      'Dualtron Storm / Spider 2',
      'Speedway 5 / Leger',
    ],
    summary:
      'Classic Minimotors EY3 throttle menu using P0–P9 plus lettered PA–Pd settings for voltage, ABS pulse braking, launch acceleration, and ECO torque scaling.',
    activationProcedure: {
      keyCombo: 'Hold [Mode] (circle/square button) for 2–3 seconds',
      entrySteps: [
        'Power ON the Dualtron using [Power] (top button on the EY3 face).',
        'Press and hold [Mode] (bottom button) for 2–3 seconds until P0 appears on the lower LCD.',
      ],
      navigationSteps: [
        'Short-press [Mode] to step through P0 → P9 → PA → Pb → Pc → Pd.',
        'Short-press the [Dot / Gear] button (middle button) to increment the value for the active P-code.',
      ],
      saveExitSteps: [
        'Press and hold [Mode] for 2–3 seconds to commit changes and return to the riding screen, or wait ~10 seconds for auto-exit.',
      ],
      safetyWarning:
        'Keep PA (Electronic Brake) at 1–3 on hills when starting with a 100% charged 60V/72V pack — level 5 regen on a full battery is the leading cause of blown Dualtron controller MOSFETs.',
    },
    settings: [
      {
        code: 'P0',
        name: 'Wheel Diameter (Inches)',
        range: '8 – 13 (model-specific)',
        defaultValue: '10 (Eagle/Victor) · 11 (Thunder/Storm) · 8.5 (Mini)',
        meaning: 'Sets tire diameter for speedometer and trip distance calculation.',
        risk: 'caution',
      },
      {
        code: 'P1',
        name: 'Battery Pack Voltage',
        range: '36 / 48 / 52 / 60 / 72',
        defaultValue: '60 (Victor/Thunder) · 52 (Mini) · 72 (Storm)',
        meaning: 'Configures pack voltage curve for accurate battery % bar and safe low-voltage cutoffs.',
        risk: 'advanced',
      },
      {
        code: 'P2',
        name: 'Number of Motor Pole Pairs',
        range: '10 – 20',
        defaultValue: '15 (most Dualtrons) · 10 (Mini)',
        meaning: 'Sets hub motor magnet pole pairs for accurate speed readout.',
        risk: 'advanced',
      },
      {
        code: 'P3',
        name: 'External Speed Sensor Source',
        range: '0 = Internal Hall · 1 = External',
        defaultValue: '0',
        meaning: 'Leave at 0 for all factory Minimotors hub motors.',
        risk: 'advanced',
      },
      {
        code: 'P4',
        name: 'Speed Units (km/h vs MPH)',
        range: '0 = km/h · 1 = MPH',
        defaultValue: '1 (US)',
        meaning: 'Switches dashboard speed and odometer units between metric and imperial.',
        risk: 'safe',
      },
      {
        code: 'P5',
        name: 'Start Mode (Zero-Start vs Kick-Start)',
        range: '0 = Zero-Start · 1 = Kick-Start',
        defaultValue: '0',
        meaning: 'Determines whether the scooter accelerates from 0 mph immediately or requires a kick push first.',
        risk: 'caution',
      },
      {
        code: 'P6',
        name: 'Cruise Control',
        range: '0 = Off · 1 = On',
        defaultValue: '0',
        meaning: 'Engages cruise hold after maintaining constant trigger position for ~7 seconds.',
        risk: 'safe',
      },
      {
        code: 'P7',
        name: 'Slow-Start Acceleration Curve',
        range: '0 (Strongest / Fastest) – 5 (Softest)',
        defaultValue: '2',
        meaning: 'NOTE: Dualtron EY3 is INVERTED — 0 is maximum instant launch torque; 5 is the gentlest wet-weather ramp.',
        risk: 'caution',
        note: 'Beginners and rain commuters should set P7 to 3 or 4.',
      },
      {
        code: 'P8',
        name: 'Controller Power Output Limit (%)',
        range: '5 – 100%',
        defaultValue: '100',
        meaning: 'Caps peak motor power across all gears for calmer commuting or extended range.',
        risk: 'safe',
      },
      {
        code: 'P9',
        name: 'Battery Save (ECO Output Scaling)',
        range: '1 (Max Save) · 2 (Mid) · 3 (Max Power / Off)',
        defaultValue: '3',
        meaning: 'Limits discharge amperage globally — 1 gives maximum range, 3 unlocks full rated torque.',
        risk: 'safe',
      },
      {
        code: 'PA',
        name: 'Electronic Brake (E-Brake) Strength',
        range: '0 (Off) – 5 (Strongest)',
        defaultValue: '2',
        meaning: 'Sets regenerative motor braking force when squeezing either brake lever.',
        risk: 'caution',
        note: 'Avoid PA = 4–5 at 100% charge on steep descents.',
      },
      {
        code: 'Pb',
        name: 'LCD Backlight Brightness',
        range: '0 (Off) – 5 (Brightest)',
        defaultValue: '3',
        meaning: 'Adjusts EY3 display backlight intensity.',
        risk: 'safe',
      },
      {
        code: 'Pc',
        name: 'Auto Power-Off Timer',
        range: '1 – 30 minutes',
        defaultValue: '5',
        meaning: 'Idle timeout before the EY3 display shuts down automatically.',
        risk: 'safe',
      },
      {
        code: 'Pd',
        name: 'Pulsing ABS Braking Assist',
        range: '0 = Off · 1 = On',
        defaultValue: '0',
        meaning: 'Pulses electronic braking rapidly under hard lever pull to help reduce wheel lockup.',
        risk: 'safe',
      },
    ],
    updatedAtLabel: '2026-04-14',
  },

  // 3. DUALTRON / MINIMOTORS EY4 COLOR TFT
  {
    id: 'dualtron-ey4-display',
    brand: 'Dualtron / Minimotors',
    modelFamily: 'Dualtron EY4 (Color TFT + Bluetooth App)',
    displayType: 'Minimotors EY4 Waterproof Color TFT',
    models: [
      'Dualtron Thunder 3',
      'Dualtron Victor Luxury+ (EY4)',
      'Dualtron Storm LTD EY4',
      'Dualtron Aminia / Popular',
      'Dualtron Togo Plus',
    ],
    summary:
      'Next-generation waterproof EY4 color TFT with both on-screen P-menu access and full Minimotors Dualtron mobile app synchronization.',
    activationProcedure: {
      keyCombo: 'Hold [Mode / M] button for 3 seconds (or use Minimotors App)',
      entrySteps: [
        'Turn ON the scooter and unlock if password lock is enabled.',
        'Press and hold [M] (Mode) for 3 seconds to open the on-screen Settings / P-Menu (or connect via Bluetooth in the official Dualtron app).',
      ],
      navigationSteps: [
        'Use [+] / [-] (or short-press [M]) to scroll through settings P0–Pd and Smart App options.',
        'Press [Power] to enter a setting, adjust with [+] / [-], and press [Power] again to confirm.',
      ],
      saveExitSteps: [
        'Press and hold [M] for 3 seconds to save and return to the live ride telemetry screen.',
      ],
      safetyWarning:
        'Always save changes while parked at 0 mph. Keep firmware updated through the official Minimotors Dualtron app and avoid setting E-brake above level 3 on 100% charged descents.',
    },
    settings: [
      {
        code: 'P0 / Tire',
        name: 'Wheel Size Calibration',
        range: '8.0 – 13.0 inches',
        defaultValue: '10.0 / 11.0 (model-specific)',
        meaning: 'Calibrates true GPS speed and distance tracking on the EY4 display.',
        risk: 'caution',
      },
      {
        code: 'P4 / Unit',
        name: 'Speed Unit (MPH / km/h)',
        range: 'MPH / km/h',
        defaultValue: 'MPH (US)',
        meaning: 'Toggles imperial or metric speed and odometer units.',
        risk: 'safe',
      },
      {
        code: 'P5 / Start',
        name: 'Safe Kick-Start vs Instant Zero-Start',
        range: 'Kick-Start / Zero-Start',
        defaultValue: 'Kick-Start',
        meaning: 'Requires a brief foot push before engaging motors when Kick-Start is active.',
        risk: 'caution',
      },
      {
        code: 'P7 / Accel',
        name: 'Acceleration Curve (0–5)',
        range: '0 (Fastest) – 5 (Smoothest)',
        defaultValue: '2',
        meaning: 'Shapes initial motor ramp torque; higher numbers soften takeoff on slick wet streets.',
        risk: 'safe',
      },
      {
        code: 'PA / E-Brake',
        name: 'Regenerative E-Brake Level',
        range: '0 (Off) – 5 (Max)',
        defaultValue: '2',
        meaning: 'Sets electronic braking force synced across front and rear motors.',
        risk: 'caution',
      },
      {
        code: 'Charge Limit',
        name: 'Smart BMS Max Charge Ceiling (App)',
        range: '80% – 100%',
        defaultValue: '100%',
        meaning: 'Limits charging to 85–90% to maximize lithium cell cycle life and leave headroom for downhill regen.',
        risk: 'safe',
      },
      {
        code: 'Speed Limit',
        name: 'Gear Speed & Safe-Mode Cap',
        range: '15% – 100% per gear',
        defaultValue: '100%',
        meaning: 'Allows custom speed limits for Gears 1–5 plus temporary Overboost/Turbo control.',
        risk: 'safe',
      },
    ],
    updatedAtLabel: '2026-04-14',
  },

  // 4. VSETT 8 / 9+ / 10+ / 11+ (NFC CENTER DISPLAY)
  {
    id: 'vsett-nfc-display',
    brand: 'VSETT',
    modelFamily: 'VSETT 8 / 9+ / 10+ / 11+ (NFC Display)',
    displayType: 'VSETT Green/Color NFC Center Console',
    models: ['VSETT 8 / 8+', 'VSETT 9 / 9+', 'VSETT 10+ / 10+R', 'VSETT 11+'],
    summary:
      'VSETT uses a custom NFC-enabled P01–P20 menu with dedicated voltage cutoff (P15), zero-start (P09), electronic brake (P11), and NFC keycard pairing.',
    activationProcedure: {
      keyCombo: 'Hold [+] and [-] together for 2–3 seconds (after NFC unlock)',
      entrySteps: [
        'Power ON the scooter with [Power], then tap your VSETT NFC keycard on the display icon to unlock.',
        'Press and hold both [+] and [-] buttons simultaneously for 2–3 seconds until P01 appears.',
      ],
      navigationSteps: [
        'Short-press [Power] to cycle forward through P01 → P20.',
        'Press [+] or [-] to raise or lower the value of the active P-code.',
      ],
      saveExitSteps: [
        'Press and hold [+] and [-] together for 2–3 seconds to save and exit (or wait ~8 seconds for auto-save).',
      ],
      safetyWarning:
        'Never alter P03 (System Voltage) or lower P15 (Low-Voltage Cutoff) below factory spec — deep lithium discharge below 3.0V/cell permanently ruins VSETT packs.',
    },
    settings: [
      {
        code: 'P01',
        name: 'Backlight Brightness',
        range: '1 – 3',
        defaultValue: '3',
        meaning: 'Adjusts console LCD brightness.',
        risk: 'safe',
      },
      {
        code: 'P02',
        name: 'Distance & Speed Units',
        range: '0 = km/h · 1 = MPH',
        defaultValue: '1',
        meaning: 'Selects metric km/h or imperial MPH readout.',
        risk: 'safe',
      },
      {
        code: 'P03',
        name: 'Nominal Battery Voltage',
        range: '48 / 52 / 60 / 72',
        defaultValue: '48 (V8) · 48 (V9+) · 60 (V10+/V11+)',
        meaning: 'Matches display voltage gauge to your VSETT battery architecture.',
        risk: 'advanced',
      },
      {
        code: 'P04',
        name: 'Auto Sleep Timer',
        range: '0 – 60 minutes',
        defaultValue: '5',
        meaning: 'Idle minutes before auto shutoff.',
        risk: 'safe',
      },
      {
        code: 'P06',
        name: 'Wheel Diameter (Inches)',
        range: '8.0 – 11.0',
        defaultValue: '8.5 (V8/V9+) · 10.0 (V10+) · 11.0 (V11+)',
        meaning: 'Calibrates speedometer and trip odometer.',
        risk: 'caution',
      },
      {
        code: 'P07',
        name: 'Motor Magnet Count',
        range: '1 – 100',
        defaultValue: '28 (V8/V9+) · 30 (V10+/V11+)',
        meaning: 'Hub motor magnet poles for RPM-to-speed calculation.',
        risk: 'advanced',
      },
      {
        code: 'P08',
        name: 'Speed / Power Output Cap (%)',
        range: '0 – 100%',
        defaultValue: '100',
        meaning: 'Limits peak power/speed percentage across all gears.',
        risk: 'safe',
      },
      {
        code: 'P09',
        name: 'Zero-Start vs Kick-Start',
        range: '0 = Zero-Start · 1 = Kick-Start',
        defaultValue: '1',
        meaning: 'Set 1 for safety kick-push start, or 0 for immediate throttle launch from 0 mph.',
        risk: 'caution',
      },
      {
        code: 'P11',
        name: 'Electronic Brake (EABS) Strength',
        range: '0 (Off) – 5 (Max)',
        defaultValue: '2',
        meaning: 'Controls motor regenerative braking when pulling either brake lever.',
        risk: 'caution',
        note: 'Set to 1–2 on 60V VSETT 10+ when riding downhill at 100% battery.',
      },
      {
        code: 'P12',
        name: 'Start Acceleration Torque',
        range: '1 (Softest) – 5 (Max Punch)',
        defaultValue: '3',
        meaning: 'Tunes takeoff smoothness; 1–2 reduces front-wheel spin in rain.',
        risk: 'safe',
      },
      {
        code: 'P15',
        name: 'Low-Voltage Controller Cutoff',
        range: '39V – 52V (pack-specific)',
        defaultValue: '40.0 (48V) · 49.0 (60V)',
        meaning: 'Voltage threshold where the controller shuts down to protect battery cells.',
        risk: 'advanced',
      },
      {
        code: 'P16',
        name: 'Odometer Reset',
        range: 'Hold [+] for 5 seconds',
        defaultValue: 'Current ODO',
        meaning: 'Clears total odometer reading to zero.',
        risk: 'caution',
      },
      {
        code: 'P17',
        name: 'Cruise Control',
        range: '0 = Off · 1 = On',
        defaultValue: '0',
        meaning: 'Holds steady throttle speed automatically after ~5 seconds.',
        risk: 'safe',
      },
      {
        code: 'P18',
        name: 'NFC Card Lock Toggle / Pairing',
        range: '0 = NFC Off · 1 = NFC Active',
        defaultValue: '1',
        meaning: 'Enables/disables NFC card unlock requirement on newer VSETT displays (check manual revision before disabling).',
        risk: 'caution',
      },
    ],
    updatedAtLabel: '2026-04-14',
  },

  // 5. KAABO WOLF KING GT / MANTIS KING GT (CENTER TFT)
  {
    id: 'kaabo-gt-tft-platform',
    brand: 'Kaabo',
    modelFamily: 'Kaabo GT Series (Center Color TFT)',
    displayType: 'Kaabo GT Waterproof Center TFT',
    models: [
      'Kaabo Mantis King GT',
      'Kaabo Wolf King GT Pro',
      'Kaabo Wolf Warrior X GT',
      'Kaabo Wolf King GTR',
    ],
    summary:
      'High-power Kaabo sinewave TFT menu featuring PIN-protected advanced settings (default PIN 1500), per-gear speed limits, torque ramp, and regenerative brake strength.',
    activationProcedure: {
      keyCombo: 'Double-press [M] (Mode) quickly — Advanced PIN: 1500',
      pinCode: '1500',
      entrySteps: [
        'Power ON the scooter using the left handlebar [Power] switch (and key/PIN unlock if set).',
        'Quickly double-press [M] (Mode button on the left thumb pod) to open the Settings menu.',
        'For Advanced Controller Settings, select Advanced and enter factory PIN 1500 using [+] / [-] and [M].',
      ],
      navigationSteps: [
        'Use [+] and [-] to move up and down the menu list.',
        'Short-press [M] to open a parameter, adjust with [+] / [-], and press [M] to confirm.',
      ],
      saveExitSteps: [
        'Select Exit or double-press [M] to save settings and return to the live telemetry dashboard.',
      ],
      safetyWarning:
        'Kaabo GT models deliver 4,000W–8,000W+ peak power. Test Start Strength and EABS adjustments in an open lot in Gear 1 before riding in traffic.',
    },
    settings: [
      {
        code: 'System Unit',
        name: 'Speed & Distance Units',
        range: 'km/h · MPH',
        defaultValue: 'MPH (US)',
        meaning: 'Switches dashboard telemetry between miles and kilometers.',
        risk: 'safe',
      },
      {
        code: 'Brightness',
        name: 'TFT Day / Night Brightness',
        range: '1 – 5',
        defaultValue: '4',
        meaning: 'Controls TFT screen luminance for sun glare or night commutes.',
        risk: 'safe',
      },
      {
        code: 'Auto Off',
        name: 'Auto Power-Down Timer',
        range: 'Off · 1 – 30 min',
        defaultValue: '5 min',
        meaning: 'Shuts down the scooter after idling unattended.',
        risk: 'safe',
      },
      {
        code: 'Start Mode',
        name: 'Kick-Start vs Zero-Start',
        range: 'Non-Zero (Kick) · Zero-Start',
        defaultValue: 'Kick-Start',
        meaning: 'Requires a kick push to arm the thumb throttle, preventing accidental launches.',
        risk: 'caution',
      },
      {
        code: 'Start Strength',
        name: 'Acceleration Launch Curve (1–5)',
        range: '1 (Softest) – 5 (Full Launch)',
        defaultValue: '3',
        meaning: 'Controls sinewave initial torque ramp on both motors.',
        risk: 'caution',
      },
      {
        code: 'EABS Level',
        name: 'Electronic Regenerative Braking',
        range: 'Off · 1 – 5',
        defaultValue: '2',
        meaning: 'Adjusts motor braking strength on lever pull; keep ≤ 2 on steep full-battery descents.',
        risk: 'caution',
      },
      {
        code: 'Cruise',
        name: 'Cruise Control Toggle',
        range: 'Off · On',
        defaultValue: 'Off',
        meaning: 'Locks current throttle speed after holding steady thumb input for ~5 seconds.',
        risk: 'safe',
      },
      {
        code: 'Wheel / Poles',
        name: 'Wheel Size & Pole Pairs (PIN 1500)',
        range: '10" / 11" · Factory poles',
        defaultValue: '10.0 (Mantis GT) · 11.0 (Wolf GT)',
        meaning: 'Speedometer calibration inside the PIN-1500 protected advanced menu.',
        risk: 'advanced',
      },
      {
        code: 'Gear Limits',
        name: 'Custom Gear 1–5 Speed/Power Caps',
        range: 'Per-gear % limit',
        defaultValue: 'Factory stepped',
        meaning: 'Fine-tune top speed and power draw individually for Gears 1 through 5.',
        risk: 'safe',
      },
    ],
    updatedAtLabel: '2026-04-14',
  },

  // 6. NAMI BURN-E 2 / KLIMA (WATERPROOF TFT)
  {
    id: 'nami-tft-platform',
    brand: 'NAMI',
    modelFamily: 'NAMI Burn-E 2 / Burn-E 2 Max / Klima',
    displayType: 'NAMI IP65 Center Color TFT',
    models: ['NAMI Burn-E 2', 'NAMI Burn-E 2 Max', 'NAMI Klima / Klima Max', 'NAMI Blast'],
    summary:
      'Independent front/rear power tuning, 5 customizable ride modes (E/D/S/C/X), acceleration strength, and progressive E-brake levels inside NAMI’s waterproof TFT console.',
    activationProcedure: {
      keyCombo: 'Hold [M] (Mode) for 3 seconds — cycle modes with [M]',
      entrySteps: [
        'Power ON the NAMI using [Power] and tap your NFC card on the display.',
        'Press and hold [M] for 3 seconds to enter the Mode Tuning menu (Front/Rear % power, Turbo, Acceleration, E-brake).',
        'For deeper system P-parameters (units, wheel size, cruise, kick-start), press and hold [+] + [-] together for 3 seconds.',
      ],
      navigationSteps: [
        'Short-press [M] to move between parameters (F = Front Power, R = Rear Power, A = Acceleration, b = E-Brake).',
        'Press [+] or [-] to adjust each setting cleanly.',
      ],
      saveExitSteps: [
        'Press and hold [M] (or [+] + [-] in System menu) for 3 seconds to save and return to the main screen.',
      ],
      safetyWarning:
        'Keep front motor power equal to or slightly lower than rear motor power on wet Seattle pavement to prevent front-wheel washout under acceleration.',
    },
    settings: [
      {
        code: 'F (Front %)',
        name: 'Front Motor Power Percentage (Per Mode)',
        range: '0% – 100% (0 = Rear-Only)',
        defaultValue: 'Mode-specific (50–100%)',
        meaning: 'Sets front sinewave controller output independently for each ride mode (E, D, S, C, X).',
        risk: 'safe',
      },
      {
        code: 'R (Rear %)',
        name: 'Rear Motor Power Percentage (Per Mode)',
        range: '30% – 100%',
        defaultValue: 'Mode-specific (60–100%)',
        meaning: 'Sets rear sinewave controller power independently per ride mode.',
        risk: 'safe',
      },
      {
        code: 'A (Accel)',
        name: 'Acceleration Strength (Per Mode)',
        range: '1 (Gentle) – 5 (Aggressive)',
        defaultValue: '3',
        meaning: 'Shapes throttle launch response for each individual ride mode.',
        risk: 'caution',
      },
      {
        code: 'b (E-Brake)',
        name: 'Electronic Brake Force (Per Mode)',
        range: '0 (Off) – 5 (Strongest)',
        defaultValue: '2',
        meaning: 'Sets electronic motor braking strength; lower to 1–2 when starting downhill at 100% charge.',
        risk: 'caution',
      },
      {
        code: 'P02 / Unit',
        name: 'Speed Units (km/h vs MPH)',
        range: '0 = km/h · 1 = MPH',
        defaultValue: '1',
        meaning: 'Switches all telemetry between MPH and km/h.',
        risk: 'safe',
      },
      {
        code: 'P06 / Wheel',
        name: 'Tire Diameter Calibration',
        range: '10.0 (Klima) · 11.0 (Burn-E)',
        defaultValue: 'Model-specific',
        meaning: 'Calibrates speedometer against tire circumference.',
        risk: 'caution',
      },
      {
        code: 'P09 / Start',
        name: 'Zero-Start vs Kick-Start',
        range: '0 = Zero-Start · 1 = Kick-Start',
        defaultValue: '1',
        meaning: 'Enables kick-push safety lock before thumb throttle engages.',
        risk: 'caution',
      },
      {
        code: 'P17 / Cruise',
        name: 'Cruise Control',
        range: '0 = Off · 1 = On',
        defaultValue: '0',
        meaning: 'Holds speed after sustained steady throttle input.',
        risk: 'safe',
      },
    ],
    updatedAtLabel: '2026-04-14',
  },

  // 7. KUKIRIN / KUGOO (G2 MAX / G2 MASTER / G3 PRO / G4 / M4 PRO)
  {
    id: 'kukirin-kugoo-p-settings',
    brand: 'Kukirin / Kugoo',
    modelFamily: 'Kukirin G2 Max / G2 Master / G3 Pro / G4 / M4 Pro',
    displayType: 'Kukirin Center LCD & TF-100 Trigger LCD',
    models: [
      'Kukirin G2 Max',
      'Kukirin G2 Master',
      'Kukirin G3 Pro',
      'Kukirin G4',
      'Kugoo M4 Pro',
    ],
    summary:
      'Kukirin displays use a streamlined P1–P9 (or P01–P20 on M4 Pro TF-100) settings menu for units, cruise control, kick-start, speed limit unlock, and voltage matching.',
    activationProcedure: {
      keyCombo: 'Triple-press [Power] (G2/G3/G4) OR Hold [Power]+[Mode] (M4 Pro TF-100)',
      entrySteps: [
        'Turn the key switch ON and press [Power] to boot the display.',
        'On Kukirin G2 Max / G2 Master / G3 Pro / G4: quickly press [Power] 3 times (or hold [Power] + [Mode] on older firmware) until P1 appears.',
        'On Kugoo M4 Pro (TF-100 trigger): press and hold [Power] + [Mode] simultaneously for 3 seconds until P01 appears.',
      ],
      navigationSteps: [
        'Short-press [Power] to step through P1 → P9 (or P01 → P20 on TF-100).',
        'Short-press [Mode] (or [+]/[-]) to toggle or adjust the selected setting value.',
      ],
      saveExitSteps: [
        'Wait 8 seconds without pressing any button (or hold [Power] + [Mode] for 3 seconds) to save and exit cleanly.',
      ],
      safetyWarning:
        'Check P3/P03 battery voltage carefully — Kukirin G2 Max is 48V, G2 Master & G3 Pro are 52V, and G4 is 60V. Selecting the wrong voltage causes inaccurate bars or E-005 cutoffs.',
    },
    settings: [
      {
        code: 'P1 / P02',
        name: 'Speed & Distance Units',
        range: '0 = km/h · 1 = MPH',
        defaultValue: '1 (US) / 0 (EU)',
        meaning: 'Switches dashboard readout between km/h and MPH.',
        risk: 'safe',
      },
      {
        code: 'P2 / P03',
        name: 'System Voltage Setting',
        range: '36 / 48 / 52 / 60',
        defaultValue: '48 (G2 Max/M4) · 52 (G2 Master/G3 Pro) · 60 (G4)',
        meaning: 'Matches display voltage curve to your battery pack.',
        risk: 'advanced',
      },
      {
        code: 'P3 / P06',
        name: 'Wheel Diameter (Inches)',
        range: '8.0 – 11.0',
        defaultValue: '10.0 (G2/G3/M4) · 11.0 (G4)',
        meaning: 'Calibrates speedometer accuracy to tire size.',
        risk: 'caution',
      },
      {
        code: 'P4 / P07',
        name: 'Motor Magnet Poles',
        range: '1 – 100',
        defaultValue: '30',
        meaning: 'Hub motor magnet pole count for speed sensor calculation.',
        risk: 'advanced',
      },
      {
        code: 'P5 / P17',
        name: 'Cruise Control',
        range: '0 = Off · 1 = On',
        defaultValue: '0',
        meaning: 'Holds constant speed after holding steady throttle for ~6 seconds.',
        risk: 'safe',
      },
      {
        code: 'P6 / P09',
        name: 'Zero-Start vs Kick-Start',
        range: '0 = Zero-Start · 1 = Kick-Start',
        defaultValue: '1',
        meaning: 'Requires pushing off ~2 mph before motor engages when set to 1.',
        risk: 'caution',
      },
      {
        code: 'P7 / P08',
        name: 'Speed Limit / Output Percentage',
        range: '0 = Limited · 1 = Unlimited (or 1–100%)',
        defaultValue: '100% / Unlimited (US)',
        meaning: 'Toggles regional speed governor or caps peak output percentage.',
        risk: 'caution',
      },
      {
        code: 'P8 / P04',
        name: 'Auto Sleep Timer',
        range: '0 – 60 minutes',
        defaultValue: '5',
        meaning: 'Automatic idle shutoff timer.',
        risk: 'safe',
      },
      {
        code: 'PA / P12',
        name: 'Start Launch Strength (Select Models)',
        range: '1 (Soft) – 5 (Strong)',
        defaultValue: '3',
        meaning: 'Adjusts off-the-line throttle punch.',
        risk: 'safe',
      },
    ],
    updatedAtLabel: '2026-04-14',
  },

  // 8. EMOVE CRUISER S / TOURING / ROADRUNNER
  {
    id: 'emove-voro-p-settings',
    brand: 'EMOVE / Voro',
    modelFamily: 'EMOVE Cruiser S / Cruiser V2 / Touring / RoadRunner',
    displayType: 'EMOVE TFT Center Display & QS-S4 Trigger',
    models: ['EMOVE Cruiser (QS-S4)', 'EMOVE Cruiser S (TFT)', 'EMOVE Cruiser V2', 'EMOVE Touring', 'EMOVE RoadRunner'],
    summary:
      'Long-range EMOVE commuter scooters use either the classic QS-S4 trigger menu (original Cruiser/Touring) or the color TFT center console (Cruiser S / V2).',
    activationProcedure: {
      keyCombo: 'Hold [Power] + [Mode] (QS-S4) OR Hold [+] + [-] (Cruiser S TFT)',
      entrySteps: [
        'Turn the ignition key ON and power on the display.',
        'On original EMOVE Cruiser / Touring (QS-S4): press and hold [Power] + [Mode] for 3 seconds until P01 appears.',
        'On EMOVE Cruiser S / V2 (center TFT): press and hold [+] and [-] simultaneously for 3 seconds to open P-settings.',
      ],
      navigationSteps: [
        'Short-press [Power] (or [M]) to cycle through P-codes.',
        'Press [Mode] (or [+]/[-]) to adjust the highlighted value.',
      ],
      saveExitSteps: [
        'Hold the entry button combo for 3 seconds (or wait 8 seconds) to store changes and exit.',
      ],
      safetyWarning:
        'Cruiser packs are 52V (P03 = 52). Setting P03 to 48 disables proper low-voltage protection; setting it to 60 causes false empty-battery cutoffs.',
    },
    settings: [
      {
        code: 'P02',
        name: 'Speed Units',
        range: '0 = km/h · 1 = MPH',
        defaultValue: '1',
        meaning: 'Switches speed and range readout between MPH and km/h.',
        risk: 'safe',
      },
      {
        code: 'P03',
        name: 'Battery Voltage',
        range: '48 / 52',
        defaultValue: '52 (Cruiser) · 48 (Touring/RoadRunner)',
        meaning: 'Locks display battery percentage and cutoff voltage to pack spec.',
        risk: 'advanced',
      },
      {
        code: 'P06',
        name: 'Wheel Diameter',
        range: '8.0 – 10.0',
        defaultValue: '10.0 (Cruiser) · 8.0 (Touring)',
        meaning: 'Tire diameter for accurate speed and range odometer.',
        risk: 'caution',
      },
      {
        code: 'P08',
        name: 'Max Power / Speed Limit (%)',
        range: '10 – 100%',
        defaultValue: '100',
        meaning: 'Limits controller power percentage across all 3 gears.',
        risk: 'safe',
      },
      {
        code: 'P09',
        name: 'Zero-Start vs Kick-Start',
        range: '0 = Zero-Start · 1 = Kick-Start',
        defaultValue: '1',
        meaning: 'Controls whether throttle works from standstill or after a kick push.',
        risk: 'caution',
      },
      {
        code: 'P11',
        name: 'Regenerative E-Brake Strength',
        range: '0 (Off) – 5 (Max)',
        defaultValue: '2',
        meaning: 'Adjusts rear hub electronic braking when pulling either lever.',
        risk: 'caution',
      },
      {
        code: 'P12',
        name: 'Acceleration Ramp',
        range: '1 (Gentle) – 5 (Snappy)',
        defaultValue: '3',
        meaning: 'Softens or sharpens initial sinewave throttle takeoff.',
        risk: 'safe',
      },
      {
        code: 'P17',
        name: 'Cruise Control',
        range: '0 = Off · 1 = On',
        defaultValue: '0',
        meaning: 'Engages cruise hold after steady throttle input.',
        risk: 'safe',
      },
    ],
    updatedAtLabel: '2026-04-14',
  },

  // 9. GOTRAX G4 / GMAX ULTRA / GX1 / GX2 / GX3
  {
    id: 'gotrax-gx-g4-settings',
    brand: 'Gotrax',
    modelFamily: 'Gotrax GX1 / GX2 / GX3 & G4 / GMAX Ultra',
    displayType: 'Gotrax GX Center LCD & G-Series Console',
    models: ['Gotrax GX1', 'Gotrax GX2', 'Gotrax GX3', 'Gotrax G4', 'Gotrax GMAX Ultra'],
    summary:
      'Dual-motor Gotrax GX models feature a full P-settings menu (units, kick-start, cruise, speed limit, brightness), while commuter G4/GMAX consoles use direct button shortcuts and keypad lock codes.',
    activationProcedure: {
      keyCombo: 'Hold [+] + [-] for 3 sec (GX1/GX2/GX3) · Hold [+] (G4/GMAX shortcuts)',
      entrySteps: [
        'Power ON the Gotrax scooter and enter your 3-digit tiller passcode if lock mode is active (default 000).',
        'On Gotrax GX1 / GX2 / GX3: press and hold both [+] and [-] simultaneously for 3 seconds until P1 appears.',
        'On Gotrax G4 / GMAX Ultra (no numeric P-menu): use direct console combos below (units, headlight, cruise, passcode).',
      ],
      navigationSteps: [
        'On GX series: short-press [Power] to cycle P1 → P6, and press [+] or [-] to change values.',
      ],
      saveExitSteps: [
        'Press and hold [+] + [-] for 3 seconds (or wait ~8 seconds) to save and exit.',
      ],
      safetyWarning:
        'If you set a custom 3-digit PIN on G4/GMAX/GX, write it down immediately — forgetting the tiller passcode requires factory reset service.',
    },
    settings: [
      {
        code: 'P1 (GX)',
        name: 'Backlight Brightness',
        range: '1 – 3',
        defaultValue: '3',
        meaning: 'Adjusts GX center display screen brightness.',
        risk: 'safe',
      },
      {
        code: 'P2 (GX)',
        name: 'Speed Units (MPH / km/h)',
        range: '0 = km/h · 1 = MPH',
        defaultValue: '1',
        meaning: 'Switches between MPH and km/h on GX models. (On G4/GMAX, hold [Power] + [+] or toggle via settings).',
        risk: 'safe',
      },
      {
        code: 'P3 (GX)',
        name: 'Zero-Start vs Kick-Start',
        range: '0 = Zero-Start · 1 = Kick-Start',
        defaultValue: '1',
        meaning: 'Controls whether you must kick off before throttle activates.',
        risk: 'caution',
      },
      {
        code: 'P4 (GX)',
        name: 'Cruise Control',
        range: '0 = Off · 1 = On',
        defaultValue: '1',
        meaning: 'Engages cruise hold after maintaining constant throttle for ~8–10 seconds.',
        risk: 'safe',
      },
      {
        code: 'P5 (GX)',
        name: 'Auto Power-Off Timer',
        range: '0 – 30 minutes',
        defaultValue: '5',
        meaning: 'Minutes idle before scooter powers down.',
        risk: 'safe',
      },
      {
        code: 'G4/GMAX Lock',
        name: 'Digital Passcode Setup (G4 / GMAX)',
        range: '000 – 999',
        defaultValue: '000 (Unlocked)',
        meaning: 'Hold [+] and [-] while powered ON to customize or disable the 3-digit console security code.',
        risk: 'caution',
      },
      {
        code: 'G4/GMAX Walk',
        name: 'Pedestrian Walk Mode & Headlight',
        range: 'Hold [-] (Walk) · Tap [Power] (Light)',
        defaultValue: 'Off',
        meaning: 'Hold [-] for 3 mph walk assist; quick-tap [Power] to toggle headlight and tail light.',
        risk: 'safe',
      },
    ],
    updatedAtLabel: '2026-04-14',
  },

  // 10. HIBOY TITAN / TITAN PRO & S2 / KS4 / MAX PRO
  {
    id: 'hiboy-titan-s2-settings',
    brand: 'Hiboy',
    modelFamily: 'Hiboy Titan / Titan Pro (QS-S4) & S2 / MAX Pro',
    displayType: 'QS-S4 Trigger (Titan) · LED Dash + Hiboy App (S2/MAX)',
    models: ['Hiboy Titan', 'Hiboy Titan Pro', 'Hiboy S2 / S2 Pro', 'Hiboy KS4 / KS4 Pro', 'Hiboy MAX Pro'],
    summary:
      'Hiboy Titan & Titan Pro use a full QS-S4 P01–P20 menu on the handlebar trigger, while S2/KS4/MAX Pro models adjust kick-start, cruise, and speed caps via the Hiboy app and dash button taps.',
    activationProcedure: {
      keyCombo: 'Titan: Hold [Power]+[Mode] 3 sec · S2/MAX: Hiboy App + Dash Taps',
      entrySteps: [
        'On Hiboy Titan / Titan Pro: power ON the display, then press and hold [Power] + [Mode] for 3 seconds until P01 appears.',
        'On Hiboy S2 / S2 Pro / KS4 / MAX Pro: pair Bluetooth in the Hiboy S2 app for Kick-Start, Cruise, and Max Speed settings, or use the dash button combos below.',
      ],
      navigationSteps: [
        'On Titan/Titan Pro: short-press [Power] to advance P01 → P20; short-press [Mode] to change values.',
      ],
      saveExitSteps: [
        'On Titan/Titan Pro: hold [Power] + [Mode] for 3 seconds (or wait 8 seconds) to save and exit.',
      ],
      safetyWarning:
        'Keep Titan P03 at 48V (48V packs). Never force S2/MAX Pro firmware from unrelated Xiaomi apps — Hiboy uses proprietary firmware.',
    },
    settings: [
      {
        code: 'P02 (Titan)',
        name: 'Units (km/h vs MPH)',
        range: '0 = km/h · 1 = MPH',
        defaultValue: '1',
        meaning: 'Toggles speed and odometer display units on Titan / Titan Pro.',
        risk: 'safe',
      },
      {
        code: 'P03 (Titan)',
        name: 'System Voltage',
        range: '48',
        defaultValue: '48',
        meaning: 'Matches Titan / Titan Pro 48V battery pack.',
        risk: 'advanced',
      },
      {
        code: 'P06 (Titan)',
        name: 'Wheel Diameter',
        range: '10.0',
        defaultValue: '10.0',
        meaning: 'Calibrates speedometer for 10-inch off-road tires.',
        risk: 'caution',
      },
      {
        code: 'P09 (Titan)',
        name: 'Zero-Start vs Kick-Start',
        range: '0 = Zero-Start · 1 = Kick-Start',
        defaultValue: '1',
        meaning: 'Selects instant throttle launch or kick-push start.',
        risk: 'caution',
      },
      {
        code: 'P11 (Titan)',
        name: 'E-ABS Braking Strength',
        range: '0 (Off) – 5 (Max)',
        defaultValue: '2',
        meaning: 'Adjusts electronic braking assist on lever pull.',
        risk: 'caution',
      },
      {
        code: 'P12 (Titan)',
        name: 'Acceleration Start Torque',
        range: '1 (Soft) – 5 (Strong)',
        defaultValue: '3',
        meaning: 'Tunes launch responsiveness for Titan / Titan Pro.',
        risk: 'safe',
      },
      {
        code: 'S2 / MAX Dash',
        name: 'S2 / KS4 / MAX Pro Button Combos',
        range: '1× Light · 2× Mode · 3× Units (select)',
        defaultValue: 'Sport / Comfort',
        meaning: 'Single-press [Power] toggles headlight; double-press switches Comfort/Sport mode; use Hiboy app for Cruise & Kick-Start.',
        risk: 'safe',
      },
    ],
    updatedAtLabel: '2026-04-14',
  },

  // 11. JOYOR S5 / S10-S / Y8-S (LH-100 / S-SERIES LCD)
  {
    id: 'joyor-s-series-p-settings',
    brand: 'Joyor / Varla',
    modelFamily: 'Joyor S5 / S10-S / Y8-S (S-Series LCD)',
    displayType: 'Joyor Color Center LCD / LH-100',
    models: ['Joyor S5', 'Joyor S10-S', 'Joyor Y8-S', 'Joyor F5S+'],
    summary:
      'Joyor S-Series displays use a compact P02–P99 menu (including P99 factory reset) accessed via the [+] and [-] buttons on the handlebar pod.',
    activationProcedure: {
      keyCombo: 'Hold [+] and [-] together for 3 seconds',
      entrySteps: [
        'Turn the scooter ON with [Power].',
        'Press and hold both [+] and [-] buttons simultaneously for ~3 seconds until P02 appears on the LCD.',
      ],
      navigationSteps: [
        'Short-press [Power] to cycle through P02, P04, P06, P07, P09, P12, P15, P16, P99.',
        'Press [+] or [-] to change the active setting.',
      ],
      saveExitSteps: [
        'Press and hold [+] and [-] together for 3 seconds (or pause 8 seconds) to save and exit.',
      ],
      safetyWarning:
        'Use P99 (Factory Restore) only if accidental P-setting changes broke your speedometer or start mode — it resets all custom preferences back to stock.',
    },
    settings: [
      {
        code: 'P02',
        name: 'Speed Units',
        range: '0 = km/h · 1 = MPH',
        defaultValue: '1 (US)',
        meaning: 'Switches dashboard speed and distance between MPH and km/h.',
        risk: 'safe',
      },
      {
        code: 'P04',
        name: 'Auto Power-Off Timer',
        range: '1 – 60 minutes',
        defaultValue: '5',
        meaning: 'Idle auto-shutoff timer.',
        risk: 'safe',
      },
      {
        code: 'P06',
        name: 'Wheel Size (Inches)',
        range: '10.0',
        defaultValue: '10.0',
        meaning: 'Calibrates speedometer to 10-inch Joyor S-series tires.',
        risk: 'caution',
      },
      {
        code: 'P07',
        name: 'Motor Magnet Count',
        range: '30',
        defaultValue: '30',
        meaning: 'Factory hub motor magnetic pole setting.',
        risk: 'advanced',
      },
      {
        code: 'P09',
        name: 'Zero-Start vs Kick-Start',
        range: '0 = Zero-Start · 1 = Kick-Start',
        defaultValue: '1',
        meaning: 'Requires kick-off speed before motor engages when set to 1.',
        risk: 'caution',
      },
      {
        code: 'P12',
        name: 'Acceleration Start Force',
        range: '1 (Smooth) – 5 (Strong)',
        defaultValue: '3',
        meaning: 'Controls off-the-line launch torque on S5 and dual-motor S10-S.',
        risk: 'safe',
      },
      {
        code: 'P15',
        name: 'Controller Power Limit (%)',
        range: '10 – 100%',
        defaultValue: '100',
        meaning: 'Caps maximum drive output percentage.',
        risk: 'safe',
      },
      {
        code: 'P16',
        name: 'Cruise Control',
        range: '0 = Off · 1 = On',
        defaultValue: '0',
        meaning: 'Maintains steady throttle speed automatically.',
        risk: 'safe',
      },
      {
        code: 'P99',
        name: 'Restore Factory Default P-Settings',
        range: 'Hold [+] for 5 seconds',
        defaultValue: 'Factory defaults',
        meaning: 'Resets all P-settings back to original factory Joyor calibration.',
        risk: 'caution',
      },
    ],
    updatedAtLabel: '2026-04-14',
  },

  // 12. SEGWAY-NINEBOT & XIAOMI (NO NUMERIC P-CODES — BUTTON COMBOS & APP TUNING)
  {
    id: 'segway-xiaomi-dashboard-combos',
    brand: 'Segway / Ninebot & Xiaomi',
    modelFamily: 'Segway Max G30/G2/F2/P100S/GT & Xiaomi M365/Pro 2/4 Pro',
    displayType: 'Integrated BLE Dashboard + Official Companion App',
    models: [
      'Ninebot Max G30P / G30LP',
      'Ninebot Max G2',
      'Ninebot F2 / F2 Pro / F40',
      'Ninebot P65 / P100S / GT1 / GT2',
      'Xiaomi M365 / Pro 2 / 4 Pro',
    ],
    summary:
      'Segway-Ninebot and Xiaomi scooters do NOT use numeric P-codes (P01–P20). Instead, ride tuning lives inside the official mobile app plus hidden physical dashboard reset & mode button sequences.',
    activationProcedure: {
      keyCombo: 'No numeric P-menu — Use Official App + Physical Reset/Mode Combos',
      entrySteps: [
        'For KERS regen strength, start speed, cruise control, and 80–90% charge limits: power ON the scooter and pair via Bluetooth in the official Segway-Ninebot or Xiaomi Home app.',
        'For a physical Controller / Bluetooth Hard Reset (clears stuck BLE pairings & soft glitches): power OFF, hold [Brake Lever] + [Throttle] fully down, then press and hold [Power] for 5–8 seconds until the scooter beeps and flashes.',
      ],
      navigationSteps: [
        'Single-press [Power] while ON: toggle headlight and rear tail light.',
        'Double-press [Power] quickly: cycle riding modes (ECO → Drive → Sport).',
      ],
      saveExitSteps: [
        'Release all controls after a hard reset, wait 3 seconds, and power back ON normally. App settings save instantly over Bluetooth.',
      ],
      safetyWarning:
        'Avoid unverified third-party speed-hack firmware flashes on Max G2 / F2 / 4 Pro — mismatched BLE/ESC firmware is a top cause of bricked controllers and E10/E31/E43 faults.',
    },
    settings: [
      {
        code: 'Hard Reset',
        name: 'Controller & Bluetooth Factory Reset',
        range: 'Hold [Brake] + [Throttle] + [Power] 5–8 sec',
        defaultValue: 'Clears soft lockups',
        meaning: 'Reboots ESC/BLE modules and resets temporary Bluetooth lockups without wiping total odometer.',
        risk: 'safe',
      },
      {
        code: '2× Power',
        name: 'Ride Mode Switch (ECO / D / S)',
        range: 'ECO · Drive (D) · Sport (S)',
        defaultValue: 'Drive (D)',
        meaning: 'Quickly double-tap [Power] to cycle efficiency and top-speed profiles.',
        risk: 'safe',
      },
      {
        code: 'App: KERS',
        name: 'Energy Recovery (Regen Braking)',
        range: 'Weak · Medium · Strong (or Off on G2)',
        defaultValue: 'Medium',
        meaning: 'Controls motor drag when releasing the throttle. Set to Weak/Off if starting downhill at 100% battery.',
        risk: 'caution',
      },
      {
        code: 'App: Start',
        name: 'Start Speed Threshold',
        range: '1.9 – 3.1 mph (0 mph on select models)',
        defaultValue: '3.1 mph (5 km/h)',
        meaning: 'Sets the kick-push speed required before the thumb throttle engages.',
        risk: 'safe',
      },
      {
        code: 'App: Charge',
        name: 'Charging Limit (Max G2 / F2 / GT)',
        range: '80% – 100%',
        defaultValue: '100%',
        meaning: 'Caps daily charging at 80–90% to extend battery longevity and protect against full-pack downhill regen spikes (E50).',
        risk: 'safe',
      },
      {
        code: 'App: TCS',
        name: 'Traction Control System (Max G2 / F2 Pro / GT)',
        range: 'Off · On',
        defaultValue: 'On',
        meaning: 'Modulates motor slip automatically on wet Seattle paint lines, gravel, and leaves.',
        risk: 'safe',
      },
      {
        code: 'App: Walk',
        name: 'Walk Mode (3 mph Push Assist)',
        range: 'Off · On',
        defaultValue: 'Off',
        meaning: 'Enables low-speed assist with flashing taillight for walking the scooter up steep ramps.',
        risk: 'safe',
      },
    ],
    updatedAtLabel: '2026-04-14',
  },
];
