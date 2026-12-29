import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { CalendarPlus, Loader2, Plus, UserCheck, X } from 'lucide-react';
import {
  ALL_WEEKDAYS,
  type BookingRecord,
  type BookingStatus,
  type OperatingDay,
  type ScooterService,
  type SiteSettings,
  type TimeWindow,
} from '../data/scooterData';
import { getWeekdayNameFromDateKey, isValidDateKey } from '../utils/bookingDates';
import { isSlotOccupied } from '../utils/bookingSlots';
import {
  ALL_BOOKING_STATUSES,
  BOOKING_STATUS_LABELS,
  isActiveBookingStatus,
} from '../utils/bookingStatus';
import {
  buildManualBookingPayload,
  createInitialManualBookingDraft,
  getManualBookingTimeSlots,
  pickFirstOpenTimeSlot,
  validateManualBookingDraft,
  type ManualBookingDraft,
  type ManualBookingPayload,
  type ManualBookingValidationErrors,
} from '../utils/manualBooking';
import { calculateRepairEstimate, formatServicePrice, type AggregatedCustomer } from '../utils/repairCalculator';

interface AdminNewBookingModalProps {
  isOpen: boolean;
  initialDateKey?: string;
  services: ScooterService[];
  settings: SiteSettings;
  existingBookings: BookingRecord[];
  customers: AggregatedCustomer[];
  occupiedSlots: Map<string, string>;
  onClose: () => void;
  onCreate: (
    payload: ManualBookingPayload,
    options: { promptConfirmationEmail: boolean },
  ) => Promise<void>;
}

export function AdminNewBookingModal({
  isOpen,
  initialDateKey,
  services,
  settings,
  existingBookings,
  customers,
  occupiedSlots,
  onClose,
  onCreate,
}: AdminNewBookingModalProps) {
  const configuredSlots = useMemo(
    () => getManualBookingTimeSlots(settings.bookingTimeSlots),
    [settings.bookingTimeSlots],
  );
  const activeServices = useMemo(
    () => services.filter((service) => service.active !== false),
    [services],
  );

  const [draft, setDraft] = useState<ManualBookingDraft>(() =>
    createInitialManualBookingDraft({
      configuredSlots,
      occupiedSlots,
      defaultDate: initialDateKey,
    }),
  );
  const [selectedCustomerKey, setSelectedCustomerKey] = useState('');
  const [errors, setErrors] = useState<ManualBookingValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setDraft(
      createInitialManualBookingDraft({
        configuredSlots,
        occupiedSlots,
        defaultDate: initialDateKey,
      }),
    );
    setSelectedCustomerKey('');
    setErrors({});
    setSubmitting(false);
    // Reset cleanly each time the modal opens with its requested date
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialDateKey]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, submitting]);

  const estimate = useMemo(
    () => calculateRepairEstimate(draft.serviceIds, activeServices),
    [draft.serviceIds, activeServices],
  );

  const windowOptions = useMemo(
    () => Array.from(new Set([...configuredSlots, draft.preferredWindow].filter(Boolean))),
    [configuredSlots, draft.preferredWindow],
  );

  const isSelectedSlotTaken =
    Boolean(draft.bookingDate) &&
    isValidDateKey(draft.bookingDate) &&
    isActiveBookingStatus(draft.status) &&
    isSlotOccupied(draft.bookingDate, draft.preferredWindow, occupiedSlots);

  if (!isOpen) return null;

  const handleApplySavedCustomer = (key: string) => {
    setSelectedCustomerKey(key);
    if (!key) return;
    const match = customers.find((c) => c.key === key);
    if (!match) return;
    setDraft((prev) => ({
      ...prev,
      riderName: match.name || prev.riderName,
      contactEmail: match.email || prev.contactEmail,
      contactPhone: match.phone || prev.contactPhone,
      address: match.address || prev.address,
      scooterModel: match.scooterModel || prev.scooterModel,
    }));
    setErrors((prev) => ({
      ...prev,
      riderName: undefined,
      contactEmail: undefined,
      contactPhone: undefined,
      address: undefined,
      scooterModel: undefined,
    }));
  };

  const handleToggleService = (serviceId: string) => {
    setDraft((prev) => {
      const exists = prev.serviceIds.includes(serviceId);
      const nextIds = exists
        ? prev.serviceIds.filter((id) => id !== serviceId)
        : prev.serviceIds.length < 12
          ? [...prev.serviceIds, serviceId]
          : prev.serviceIds;
      const nextEst = calculateRepairEstimate(nextIds, activeServices);
      return {
        ...prev,
        serviceIds: nextIds,
        estimatedMinutes: nextEst.estimatedMinutes > 0 ? nextEst.estimatedMinutes : prev.estimatedMinutes,
        estimatedLaborLabel:
          nextEst.selectedServices.length > 0 ? nextEst.estimatedLaborLabel : '',
      };
    });
    setErrors((prev) => ({ ...prev, services: undefined }));
  };

  const handleDateChange = (nextDate: string) => {
    const derivedDay =
      nextDate && isValidDateKey(nextDate)
        ? (getWeekdayNameFromDateKey(nextDate) as OperatingDay | null)
        : null;
    const nextWindow =
      nextDate && isValidDateKey(nextDate)
        ? isSlotOccupied(nextDate, draft.preferredWindow, occupiedSlots)
          ? pickFirstOpenTimeSlot(nextDate, configuredSlots, occupiedSlots)
          : draft.preferredWindow
        : draft.preferredWindow;

    setDraft((prev) => ({
      ...prev,
      bookingDate: nextDate,
      preferredDay: derivedDay ?? prev.preferredDay,
      preferredWindow: nextWindow,
    }));
    setErrors((prev) => ({ ...prev, bookingDate: undefined, preferredWindow: undefined }));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const validationErrors = validateManualBookingDraft(draft, occupiedSlots);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const existingRefs = existingBookings.map((b) => b.referenceId);
      const payload = buildManualBookingPayload(draft, activeServices, existingRefs);
      await onCreate(payload, {
        promptConfirmationEmail:
          draft.status === 'confirmed' && draft.promptConfirmationEmail,
      });
      onClose();
    } catch (err) {
      setErrors({
        general:
          err instanceof Error
            ? err.message
            : 'Could not create the booking. Please review the fields and try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="manual-booking-modal-title"
      data-testid="manual-booking-modal"
      onClick={(event) => {
        if (event.target === event.currentTarget && !submitting) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-3xl my-4 rounded-[22px] cockpit-panel text-ink shadow-2xl overflow-hidden border border-line">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-line flex items-center justify-between gap-4 bg-surface-card/70">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-[10px] bg-accent/15 text-accent-soft inline-flex items-center justify-center shrink-0">
              <CalendarPlus className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <p className="font-mono text-[10px] font-semibold tracking-wider text-accent-soft uppercase">
                Manual Dispatch Entry
              </p>
              <h2 id="manual-booking-modal-title" className="text-lg font-semibold text-ink">
                Add New Booking
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close add booking modal"
            className="min-w-[36px] min-h-[36px] rounded-[10px] os-glass-control inline-flex items-center justify-center text-ink-muted hover:text-ink cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {errors.general && (
            <div
              role="alert"
              className="rounded-[12px] bg-rose-500/12 border border-rose-500/40 px-4 py-3 text-xs font-medium text-rose-700 dark:text-rose-300"
            >
              {errors.general}
            </div>
          )}

          {/* Optional CRM Quick-Fill */}
          {customers.length > 0 && (
            <div className="rounded-[14px] surface-inset p-3.5 flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex items-center gap-2 text-xs font-medium text-ink-secondary shrink-0">
                <UserCheck className="w-4 h-4 text-accent-soft" aria-hidden="true" />
                <span>Repeat Rider?</span>
              </div>
              <select
                aria-label="Prefill from saved customer"
                value={selectedCustomerKey}
                onChange={(e) => handleApplySavedCustomer(e.target.value)}
                className="flex-1 min-h-[38px] px-3 rounded-[10px] input-inset text-xs"
              >
                <option value="">Enter new customer details below...</option>
                {customers.map((customer) => (
                  <option key={customer.key} value={customer.key}>
                    {customer.name} · {customer.email || customer.phone}
                    {customer.scooterModel ? ` (${customer.scooterModel})` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Rider & Scooter Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="manual-rider-name" className="text-xs font-semibold text-ink">
                Rider Name *
              </label>
              <input
                id="manual-rider-name"
                type="text"
                value={draft.riderName}
                onChange={(e) => {
                  setDraft({ ...draft, riderName: e.target.value });
                  if (errors.riderName) setErrors({ ...errors, riderName: undefined });
                }}
                placeholder="e.g. Jordan Lee"
                className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
              />
              {errors.riderName && (
                <p className="text-[11px] text-rose-600 dark:text-rose-300">{errors.riderName}</p>
              )}
            </div>

            <div className="space-y-1">
              <label htmlFor="manual-scooter-model" className="text-xs font-semibold text-ink">
                Scooter Model *
              </label>
              <input
                id="manual-scooter-model"
                type="text"
                value={draft.scooterModel}
                onChange={(e) => {
                  setDraft({ ...draft, scooterModel: e.target.value });
                  if (errors.scooterModel) setErrors({ ...errors, scooterModel: undefined });
                }}
                placeholder="e.g. Segway Ninebot Max G30P"
                className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
              />
              {errors.scooterModel && (
                <p className="text-[11px] text-rose-600 dark:text-rose-300">{errors.scooterModel}</p>
              )}
            </div>

            <div className="space-y-1">
              <label htmlFor="manual-contact-email" className="text-xs font-semibold text-ink">
                Contact Email *
              </label>
              <input
                id="manual-contact-email"
                type="email"
                value={draft.contactEmail}
                onChange={(e) => {
                  setDraft({ ...draft, contactEmail: e.target.value });
                  if (errors.contactEmail) setErrors({ ...errors, contactEmail: undefined });
                }}
                placeholder="rider@example.com"
                className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
              />
              {errors.contactEmail && (
                <p className="text-[11px] text-rose-600 dark:text-rose-300">{errors.contactEmail}</p>
              )}
            </div>

            <div className="space-y-1">
              <label htmlFor="manual-contact-phone" className="text-xs font-semibold text-ink">
                Contact Phone *
              </label>
              <input
                id="manual-contact-phone"
                type="tel"
                value={draft.contactPhone}
                onChange={(e) => {
                  setDraft({ ...draft, contactPhone: e.target.value });
                  if (errors.contactPhone) setErrors({ ...errors, contactPhone: undefined });
                }}
                placeholder="(206) 555-0199"
                className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
              />
              {errors.contactPhone && (
                <p className="text-[11px] text-rose-600 dark:text-rose-300">{errors.contactPhone}</p>
              )}
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label htmlFor="manual-address" className="text-xs font-semibold text-ink">
                Service Address *
              </label>
              <input
                id="manual-address"
                type="text"
                value={draft.address}
                onChange={(e) => {
                  setDraft({ ...draft, address: e.target.value });
                  if (errors.address) setErrors({ ...errors, address: undefined });
                }}
                placeholder="e.g. 1420 E Pike St, Seattle, WA 98122"
                className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
              />
              {errors.address && (
                <p className="text-[11px] text-rose-600 dark:text-rose-300">{errors.address}</p>
              )}
            </div>
          </div>

          {/* Schedule & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-line">
            <div className="space-y-1">
              <label htmlFor="manual-status" className="text-xs font-semibold text-ink">
                Status
              </label>
              <select
                id="manual-status"
                value={draft.status}
                onChange={(e) => {
                  setDraft({ ...draft, status: e.target.value as BookingStatus });
                  if (errors.preferredWindow) setErrors({ ...errors, preferredWindow: undefined });
                }}
                className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
              >
                {ALL_BOOKING_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {BOOKING_STATUS_LABELS[status]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="manual-booking-date" className="text-xs font-semibold text-ink">
                Appointment Date
              </label>
              <input
                id="manual-booking-date"
                type="date"
                value={draft.bookingDate}
                onChange={(e) => handleDateChange(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm tabular-nums"
              />
              {errors.bookingDate && (
                <p className="text-[11px] text-rose-600 dark:text-rose-300">{errors.bookingDate}</p>
              )}
            </div>

            <div className="space-y-1">
              <label htmlFor="manual-preferred-day" className="text-xs font-semibold text-ink">
                Day of Week
              </label>
              <select
                id="manual-preferred-day"
                value={draft.preferredDay}
                onChange={(e) =>
                  setDraft({ ...draft, preferredDay: e.target.value as OperatingDay })
                }
                className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
              >
                {ALL_WEEKDAYS.map((day) => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="manual-time-window" className="text-xs font-semibold text-ink">
                Arrival Window *
              </label>
              <select
                id="manual-time-window"
                value={draft.preferredWindow}
                onChange={(e) => {
                  setDraft({ ...draft, preferredWindow: e.target.value as TimeWindow });
                  if (errors.preferredWindow) setErrors({ ...errors, preferredWindow: undefined });
                }}
                className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
              >
                {windowOptions.map((slot) => {
                  const occupied =
                    Boolean(draft.bookingDate) &&
                    isValidDateKey(draft.bookingDate) &&
                    isActiveBookingStatus(draft.status) &&
                    isSlotOccupied(draft.bookingDate, slot, occupiedSlots);
                  return (
                    <option key={slot} value={slot} disabled={occupied}>
                      {occupied ? `${slot} — Booked` : slot}
                    </option>
                  );
                })}
              </select>
              {errors.preferredWindow && (
                <p className="text-[11px] text-rose-600 dark:text-rose-300">
                  {errors.preferredWindow}
                </p>
              )}
            </div>
          </div>

          {isSelectedSlotTaken && !errors.preferredWindow && (
            <p
              role="alert"
              className="rounded-[10px] bg-rose-500/12 border border-rose-500/40 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300"
            >
              That date and arrival window is already booked by an active job. Choose another open
              slot or mark this entry Completed / Cancelled.
            </p>
          )}

          {/* Services & Estimate */}
          <div className="space-y-3 pt-2 border-t border-line">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-ink">
                Requested Services *{' '}
                <span className="font-mono font-normal text-ink-muted">
                  ({draft.serviceIds.length} selected)
                </span>
              </span>
              {estimate.selectedServices.length > 0 && (
                <span className="font-mono text-xs text-accent-soft tabular-nums">
                  Est. {estimate.estimatedLaborLabel} · {estimate.estimatedMinutes} min
                </span>
              )}
            </div>

            <div className="surface-inset rounded-[14px] p-3 grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto">
              {activeServices.map((service) => {
                const checked = draft.serviceIds.includes(service.id);
                return (
                  <label
                    key={service.id}
                    className={`flex items-start gap-2.5 rounded-[10px] px-3 py-2 text-xs border transition-colors cursor-pointer ${
                      checked
                        ? 'bg-accent/12 border-accent/45 text-ink'
                        : 'bg-surface-card border-line text-ink-secondary hover:text-ink hover:border-line-strong'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleToggleService(service.id)}
                      className="mt-0.5 accent-accent shrink-0 cursor-pointer"
                    />
                    <span className="flex-1 min-w-0">
                      <span className="block font-semibold text-ink leading-snug">
                        {service.title}
                      </span>
                      <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                        {formatServicePrice(service)} · {service.durationMinutes} min
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1 sm:col-span-1">
                <label htmlFor="manual-custom-service" className="text-xs font-semibold text-ink">
                  Or Custom Repair Title
                </label>
                <input
                  id="manual-custom-service"
                  type="text"
                  value={draft.customServiceTitle}
                  onChange={(e) => {
                    setDraft({ ...draft, customServiceTitle: e.target.value });
                    if (errors.services) setErrors({ ...errors, services: undefined });
                  }}
                  placeholder="e.g. Controller swap"
                  className="w-full min-h-[38px] px-3 rounded-[10px] input-inset text-xs"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="manual-labor-label" className="text-xs font-semibold text-ink">
                  Quoted Labor Label
                </label>
                <input
                  id="manual-labor-label"
                  type="text"
                  value={draft.estimatedLaborLabel}
                  onChange={(e) => setDraft({ ...draft, estimatedLaborLabel: e.target.value })}
                  placeholder={estimate.estimatedLaborLabel || '$65 / TBD'}
                  className="w-full min-h-[38px] px-3 rounded-[10px] input-inset text-xs"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="manual-minutes" className="text-xs font-semibold text-ink">
                  Est. Duration (min)
                </label>
                <input
                  id="manual-minutes"
                  type="number"
                  min={0}
                  max={600}
                  value={draft.estimatedMinutes}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      estimatedMinutes: Number.parseInt(e.target.value, 10) || 0,
                    })
                  }
                  className="w-full min-h-[38px] px-3 rounded-[10px] input-inset text-xs tabular-nums"
                />
                {errors.estimatedMinutes && (
                  <p className="text-[11px] text-rose-600 dark:text-rose-300">
                    {errors.estimatedMinutes}
                  </p>
                )}
              </div>
            </div>

            {errors.services && (
              <p className="text-[11px] text-rose-600 dark:text-rose-300">{errors.services}</p>
            )}
          </div>

          {/* Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-line">
            <div className="space-y-1">
              <label htmlFor="manual-notes" className="text-xs font-semibold text-ink">
                Rider / Job Notes (Visible in My Account)
              </label>
              <textarea
                id="manual-notes"
                rows={3}
                maxLength={2000}
                value={draft.notes}
                onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                placeholder="Booked by phone/text, gate code, symptoms..."
                className="w-full p-3 rounded-[10px] input-inset text-xs"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="manual-admin-notes" className="text-xs font-semibold text-ink">
                Internal Mechanic Notes (Private)
              </label>
              <textarea
                id="manual-admin-notes"
                rows={3}
                maxLength={2000}
                value={draft.adminNotes}
                onChange={(e) => setDraft({ ...draft, adminNotes: e.target.value })}
                placeholder="Parts to pack, quote notes, follow-up reminders..."
                className="w-full p-3 rounded-[10px] input-inset text-xs"
              />
            </div>
          </div>

          {draft.status === 'confirmed' && (
            <label className="flex items-center gap-2.5 text-xs text-ink-secondary cursor-pointer select-none">
              <input
                type="checkbox"
                checked={draft.promptConfirmationEmail}
                onChange={(e) =>
                  setDraft({ ...draft, promptConfirmationEmail: e.target.checked })
                }
                className="accent-accent cursor-pointer"
              />
              <span>Open confirmation email composer right after creating this booking</span>
            </label>
          )}

          {/* Footer Actions */}
          <div className="pt-3 border-t border-line flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="min-h-[42px] px-4 py-2 rounded-[10px] os-glass-control text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || isSelectedSlotTaken}
              data-testid="manual-booking-submit"
              className="min-h-[42px] px-5 py-2 rounded-[10px] os-cta-glow disabled:opacity-50 disabled:cursor-not-allowed text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  Creating Booking...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Create Booking
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
