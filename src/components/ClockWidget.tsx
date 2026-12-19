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
    <div className="os-glass rounded-[14px] p-4 sm:p-5 text-ink">
      <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-3.5 sm:gap-4 items-center">
        {/* Left: Shadowed-Inset Digital Seattle Time Readout */}
        <div className="surface-inset rounded-[10px] px-4 py-3 flex items-center justify-between sm:justify-start gap-3">
          <div
            className="flex items-baseline gap-1.5 leading-none whitespace-nowrap"
            aria-label={`Seattle time ${schedule.timeString}`}
          >
            <span className="font-time font-semibold text-3xl sm:text-[34px] tracking-tight text-ink tabular-nums">
              {schedule.hours}:{schedule.minutes}
            </span>
            <span className="font-mono text-[11px] font-medium tracking-[0.08em] text-accent-soft">
              {schedule.period}
            </span>
          </div>
          <DotGlyph size={26} color="var(--theme-ink-primary)" accentColor="var(--cockpit-accent)" />
        </div>

        {/* Right: Seattle Operating Window & Tactile Day Indicators */}
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <span className="font-mono text-[11px] text-ink-muted whitespace-nowrap">
              Seattle PT · {schedule.dayLabel}
            </span>
            <span
              className={`font-mono text-[11px] font-medium whitespace-nowrap ${
                schedule.isBlackoutToday
                  ? 'text-rose-700 dark:text-rose-400'
                  : schedule.isOpenNow
                    ? 'text-eco'
                    : 'text-accent-soft'
              }`}
            >
              {schedule.isBlackoutToday
                ? 'Closed Today'
                : schedule.isOpenNow
                  ? 'Open Today'
                  : 'By Appointment'}
            </span>
          </div>

          <p className="text-sm font-medium text-ink-secondary">{settings.hoursShort}</p>

          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-0.5">
            <div
              className="surface-inset p-1 rounded-[7px] flex items-center gap-1"
              aria-label={`Operating days: ${formatOperatingDaysSummary(settings.operatingDays)}`}
            >
              {ALL_WEEKDAYS.map((dayName, idx) => {
                const active = openSet.has(dayName);
                return (
                  <span
                    key={dayName}
                    title={`${dayName}: ${active ? 'Open for bookings' : 'Closed'}`}
                    className={`w-5 h-5 rounded-[4px] text-[10px] font-mono font-medium inline-flex items-center justify-center transition-colors ${
                      active
                        ? 'bg-surface-raised border border-line-strong text-ink shadow-2xs'
                        : 'text-ink-muted/65'
                    }`}
                  >
                    {DAY_LETTERS[idx]}
                  </span>
                );
              })}
            </div>
            <a
              href={phoneHref}
              className="font-mono text-xs font-medium text-accent-soft hover:text-ink transition-colors whitespace-nowrap shrink-0"
            >
              {settings.phoneDisplay}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
