import { useEffect, useState } from 'react';
import { ALL_WEEKDAYS, type SiteSettings } from '../data/scooterData';
import { formatOperatingDaysSummary } from '../utils/bookingDates';
import { getSeattleScheduleStatus } from '../utils/repairCalculator';
import { formatPhoneHref } from '../utils/phoneLinks';
import { DotGlyph } from './DotGlyph';

interface ClockWidgetProps {
  settings: SiteSettings;
}

const DAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const;

export function ClockWidget({ settings }: ClockWidgetProps) {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const schedule = getSeattleScheduleStatus(now, {
    operatingDays: settings.operatingDays,
    blackoutDates: settings.blackoutDates,
  });
  const phoneHref = formatPhoneHref(settings.phoneDisplay);
  const openSet = new Set(settings.operatingDays);

  return (
    <div className="scooter-bezel rounded-[22px] p-2.5">
      <div className="lcd-screen rounded-[15px] p-4 grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-4 items-center text-[#EEF4FF]">
        {/* Left: Backlit VA-LCD Seattle Time Box */}
        <div className="lcd-frame rounded-[12px] px-3.5 py-2.5 flex items-center justify-between sm:justify-start gap-3">
          <div
            className="flex items-end gap-1.5 leading-none"
            aria-label={`Seattle time ${schedule.timeString}`}
          >
            <div className="flex flex-col items-end leading-none">
              <span className="font-dot text-3xl sm:text-4xl font-extrabold tracking-tight lcd-glow tabular-nums">
                {schedule.hours}
              </span>
              <span className="font-dot text-3xl sm:text-4xl font-extrabold tracking-tight lcd-glow tabular-nums">
                {schedule.minutes}
              </span>
            </div>
            <span className="font-mono text-[11px] font-bold tracking-wider lcd-glow-red pb-1">
              {schedule.period}
            </span>
          </div>
          <DotGlyph size={40} color="#EEF4FF" accentColor="var(--cockpit-accent)" />
        </div>

        {/* Right: Seattle Operating Window & Backlit Day Segments */}
        <div className="min-w-0 space-y-2">
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-[11px] font-medium text-[#94A3B8] tracking-wide">
              SEATTLE PT · {schedule.dayLabel}
            </span>
            <span
              className={`font-mono text-[11px] font-semibold tracking-wide ${
                schedule.isBlackoutToday
                  ? 'lcd-glow-red'
                  : schedule.isOpenNow
                    ? 'lcd-glow-green'
                    : 'lcd-glow'
              }`}
            >
              {schedule.isBlackoutToday
                ? 'CLOSED TODAY'
                : schedule.isOpenNow
                  ? 'OPEN TODAY'
                  : 'BY APPOINTMENT'}
            </span>
          </div>

          <p className="text-sm font-semibold text-[#EEF4FF]">{settings.hoursShort}</p>

          {/* Backlit vs Ghosted Operating Days Segments (M T W T F S S) */}
          <div className="flex items-center justify-between gap-3 pt-0.5">
            <div
              className="flex items-center gap-1"
              aria-label={`Operating days: ${formatOperatingDaysSummary(settings.operatingDays)}`}
            >
              {ALL_WEEKDAYS.map((dayName, idx) => {
                const active = openSet.has(dayName);
                return (
                  <span
                    key={dayName}
                    title={`${dayName}: ${active ? 'Open for bookings' : 'Closed'}`}
                    className={`w-5 h-5 rounded text-[11px] font-mono font-semibold inline-flex items-center justify-center ${
                      active
                        ? 'bg-[#EEF4FF]/15 border border-[#EEF4FF]/40 text-[#EEF4FF]'
                        : 'bg-white/[0.03] border border-white/[0.06] lcd-ghost'
                    }`}
                  >
                    {DAY_LETTERS[idx]}
                  </span>
                );
              })}
            </div>
            <a
              href={phoneHref}
              className="font-mono text-xs font-semibold text-accent-soft hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              {settings.phoneDisplay}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
