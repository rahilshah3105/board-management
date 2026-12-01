import { MintCalendar } from '../mint-ui';

function pad(value) {
  return String(value).padStart(2, '0');
}

/** Convert an ISO datetime (or a bare yyyy-MM-dd) into the calendar's yyyy-MM-dd value. */
function toCalendarValue(value) {
  if (!value || typeof value !== 'string') return '';
  // Full ISO datetimes (e.g. local midnight stored via toISOString()) must be
  // converted back to the local calendar day, not truncated at the UTC prefix.
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function todayValue() {
  const today = new Date();
  return `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
}

/** Thin compatibility wrapper: callers keep receiving a full ISO datetime string. */
const DatePicker = ({ value, onChange, placeholder = 'Select date' }) => {
  const handleChange = (isoDate) => {
    if (!isoDate) {
      onChange?.('');
      return;
    }
    onChange?.(new Date(`${isoDate}T00:00:00`).toISOString());
  };

  return (
    <MintCalendar
      className="chintamani-calendar"
      fullWidth
      clearable={false}
      max={todayValue()}
      value={toCalendarValue(value)}
      onChange={handleChange}
      eventStyle={false}
      placeholder={placeholder}
    />
  );
};

export default DatePicker;
