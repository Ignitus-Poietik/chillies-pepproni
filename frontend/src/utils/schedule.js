export const ALL_WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

const SHORT_DAY_MAP = {
  Monday: 'Mon',
  Tuesday: 'Tue',
  Wednesday: 'Wed',
  Thursday: 'Thu',
  Friday: 'Fri',
  Saturday: 'Sat',
  Sunday: 'Sun',
};

export function formatTime12h(time24) {
  if (!time24 || typeof time24 !== 'string' || !time24.includes(':')) {
    return time24 || '';
  }
  const [hStr, mStr] = time24.split(':');
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return time24;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function formatDaysLabel(openDays) {
  const days =
    Array.isArray(openDays) && openDays.length > 0
      ? ALL_WEEKDAYS.filter((d) => openDays.includes(d))
      : ALL_WEEKDAYS;

  if (days.length === 7) return 'Mon – Sun';
  if (
    days.length === 5 &&
    days[0] === 'Monday' &&
    days[4] === 'Friday'
  ) {
    return 'Mon – Fri';
  }
  if (
    days.length === 6 &&
    days[0] === 'Monday' &&
    days[5] === 'Saturday'
  ) {
    return 'Mon – Sat';
  }
  return days.map((d) => SHORT_DAY_MAP[d] || d.slice(0, 3)).join(', ');
}

export function formatScheduleSummary(settings) {
  if (!settings) return 'Mon – Sun: 8:00 AM – 10:30 PM';
  const openTime = settings.open_time || '08:00';
  const closeTime = settings.close_time || '22:30';
  const daysPart = formatDaysLabel(settings.open_days);
  return `${daysPart}: ${formatTime12h(openTime)} – ${formatTime12h(closeTime)}`;
}

export function getLocalIsoDate(dateObj = new Date()) {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function evaluateStoreSchedule(settings, now = new Date()) {
  if (!settings) {
    return {
      isOrderingOpen: true,
      isDeliveryOpen: true,
      isPickupOpen: true,
      isOutsideHours: false,
      closedReason: '',
      formattedWindow: '8:00 AM – 10:30 PM',
      scheduleSummary: 'Mon – Sun: 8:00 AM – 10:30 PM',
    };
  }

  const openTime = settings.open_time || '08:00';
  const closeTime = settings.close_time || '22:30';
  const formattedWindow = `${formatTime12h(openTime)} – ${formatTime12h(closeTime)}`;
  const scheduleSummary = formatScheduleSummary(settings);

  // 1. Manual whole-store toggle
  if (settings.is_ordering_open === false) {
    return {
      isOrderingOpen: false,
      isDeliveryOpen: false,
      isPickupOpen: false,
      isOutsideHours: false,
      closedReason:
        settings.closed_reason ||
        `Online ordering is currently paused. Service hours: ${scheduleSummary}.`,
      formattedWindow,
      scheduleSummary,
    };
  }

  // 2. If both delivery and pickup are disabled
  if (settings.delivery_enabled === false && settings.pickup_enabled === false) {
    return {
      isOrderingOpen: false,
      isDeliveryOpen: false,
      isPickupOpen: false,
      isOutsideHours: false,
      closedReason:
        settings.closed_reason ||
        `Delivery and pickup are currently closed. Service hours: ${scheduleSummary}.`,
      formattedWindow,
      scheduleSummary,
    };
  }

  // 3. Automatic schedule enforcement (open days, closed dates, and delivery hours)
  const autoClose = settings.auto_close_outside_hours ?? true;
  if (autoClose) {
    const todayIso = getLocalIsoDate(now);
    const closedDates = Array.isArray(settings.closed_dates)
      ? settings.closed_dates
      : [];

    if (closedDates.includes(todayIso)) {
      return {
        isOrderingOpen: false,
        isDeliveryOpen: false,
        isPickupOpen: false,
        isOutsideHours: true,
        closedReason: `We are closed for orders today (${todayIso}).`,
        formattedWindow,
        scheduleSummary,
      };
    }

    const weekdayName = ALL_WEEKDAYS[(now.getDay() + 6) % 7];
    const openDays =
      Array.isArray(settings.open_days) && settings.open_days.length > 0
        ? settings.open_days
        : ALL_WEEKDAYS;

    if (!openDays.includes(weekdayName)) {
      return {
        isOrderingOpen: false,
        isDeliveryOpen: false,
        isPickupOpen: false,
        isOutsideHours: true,
        closedReason: `Online ordering is closed on ${weekdayName}s. Open hours: ${scheduleSummary}.`,
        formattedWindow,
        scheduleSummary,
      };
    }

    const [openH, openM] = openTime.split(':').map((n) => parseInt(n, 10));
    const [closeH, closeM] = closeTime.split(':').map((n) => parseInt(n, 10));

    if (!Number.isNaN(openH) && !Number.isNaN(closeH)) {
      const openMins = openH * 60 + (openM || 0);
      const closeMins = closeH * 60 + (closeM || 0);
      const currentMins = now.getHours() * 60 + now.getMinutes();

      const inWindow =
        openMins <= closeMins
          ? currentMins >= openMins && currentMins <= closeMins
          : currentMins >= openMins || currentMins <= closeMins;

      if (!inWindow) {
        return {
          isOrderingOpen: false,
          isDeliveryOpen: false,
          isPickupOpen: false,
          isOutsideHours: true,
          closedReason: `Online ordering is automatically closed outside delivery hours (${scheduleSummary}).`,
          formattedWindow,
          scheduleSummary,
        };
      }
    }
  }

  return {
    isOrderingOpen: true,
    isDeliveryOpen: settings.delivery_enabled !== false,
    isPickupOpen: settings.pickup_enabled !== false,
    isOutsideHours: false,
    closedReason: '',
    formattedWindow,
    scheduleSummary,
  };
}
