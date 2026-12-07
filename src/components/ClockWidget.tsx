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
    <div className="os-glass rounded-[24px] p-5 text-[#F4F8FF]">
      <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-4 sm:gap-5 items-center">
        {/* Left: Luminous Thin-Weight Seattle Time Readout */}
        <div className="flex items-center justify-between sm:justify-start gap-3.5 sm:pr-5 sm:border-r sm:border-white/[0.08]">
          <div
            className="flex items-baseline gap-1.5 leading-none"
            aria-label={`Seattle time ${schedule.timeString}`}
          >
            <span className="font-sans font-extralight text-4xl sm:text-[42px] tracking-tight os-text-glow tabular-nums">
              {schedule.hours}:{schedule.minutes}
            </span>
            <span className="font-mono text-[11px] font-medium tracking-[0.14em] text-accent-soft">
              {schedule.period}
            </span>
          </div>
          <DotGlyph size={32} color="#F4F8FF" accentColor="var(--cockpit-accent)" />
        </div>

        {/* Right: Seattle Operating Window & Translucent Day Indicators */}
        <div className="min-w-0 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-[11px] font-normal text-[#94A3B8] tracking-[0.12em]">
              SEATTLE PT · {schedule.dayLabel}
            </span>
            <span
              className={`font-mono text-[11px] font-medium tracking-[0.1em] ${
                schedule.isBlackoutToday
                  ? 'text-[#F87171]'
                  : schedule.isOpenNow
                    ? 'text-[#4ADE80]'
                    : 'text-accent-soft'
              }`}
            >
              {schedule.isBlackoutToday
                ? 'CLOSED TODAY'
                : schedule.isOpenNow
                  ? 'OPEN TODAY'
                  : 'BY APPOINTMENT'}
            </span>
          </div>

          <p className="text-sm font-light text-[#E8F0FF]">{settings.hoursShort}</p>

          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-0.5">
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
                    className={`w-5 h-5 rounded-md text-[10px] font-mono font-medium inline-flex items-center justify-center transition-colors ${
                      active
                        ? 'bg-accent/20 border border-accent/45 text-[#F4F8FF] shadow-[0_0_10px_-2px_rgba(var(--cockpit-accent-rgb),0.55)]'
                        : 'bg-white/[0.03] border border-white/[0.06] text-[#64748B]/70'
                    }`}
                  >
                    {DAY_LETTERS[idx]}
                  </span>
                );
              })}
            </div>
            <a
              href={phoneHref}
              className="font-mono text-xs font-medium text-accent-soft hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              {settings.phoneDisplay}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
