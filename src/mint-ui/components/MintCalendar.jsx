import React, { useEffect, useMemo, useRef, useState } from 'react';
import MintSelect from './MintSelect';
import './mint-controls.css';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

function pad(value) {
  return String(value).padStart(2, '0');
}

function toISODate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function toISOMonth(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

function fromISO(value) {
  if (!value || typeof value !== 'string') return null;
  const match = value.match(/^(\d{4})-(\d{2})(?:-(\d{2}))?/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = match[3] ? Number(match[3]) : 1;
  if (month < 0 || month > 11) return null;
  return new Date(year, month, day);
}

function formatValue(value, mode) {
  const date = fromISO(value);
  if (!date) return '';
  try {
    return new Intl.DateTimeFormat(undefined, {
      year: 'numeric',
      month: 'short',
      ...(mode === 'date' ? { day: 'numeric' } : {}),
    }).format(date);
  } catch {
    return mode === 'month' ? `${MONTHS[date.getMonth()].slice(0, 3)} ${date.getFullYear()}` : toISODate(date);
  }
}

function CalendarIcon() {
  return (
    <svg className="mint-calendar-control__icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <rect x="2.75" y="4.25" width="14.5" height="13" rx="2.2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M6.5 2.5v3.5M13.5 2.5v3.5M3 8.25h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function Chevron({ direction }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d={direction === 'left' ? 'm12.5 5-5 5 5 5' : 'm7.5 5 5 5-5 5'}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Full custom date / month picker. Emits native-like ISO strings by default.
 * `eventStyle={false}` emits the ISO string directly.
 */
export default function MintCalendar({
  value,
  defaultValue = '',
  onChange,
  mode = 'date',
  name,
  id,
  placeholder,
  disabled = false,
  clearable = true,
  eventStyle = true,
  fullWidth = false,
  min,
  max,
  className = '',
  ariaLabel,
}) {
  const currentValue = value !== undefined ? value : defaultValue;
  const parsed = fromISO(currentValue);
  const initial = parsed || new Date();

  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const dayRefs = useRef({});
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(initial.getFullYear());
  const [viewMonth, setViewMonth] = useState(initial.getMonth());
  const [activeDate, setActiveDate] = useState(initial);
  const [focusIso, setFocusIso] = useState(null);

  useEffect(() => {
    const date = fromISO(currentValue);
    if (!date) return;
    setViewYear(date.getFullYear());
    setViewMonth(date.getMonth());
    setActiveDate(date);
  }, [currentValue]);

  useEffect(() => {
    if (!open) return undefined;
    const handlePointerDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [open]);

  useEffect(() => {
    if (!open || !focusIso) return;
    const node = dayRefs.current[focusIso];
    if (node && typeof node.focus === 'function') node.focus();
    setFocusIso(null);
  }, [focusIso, open, viewYear, viewMonth]);

  const emit = (next) => {
    if (eventStyle) {
      onChange?.({ target: { value: next, name: name || '' } });
    } else {
      onChange?.(next);
    }
  };

  const close = ({ restoreFocus = false } = {}) => {
    setOpen(false);
    if (restoreFocus && triggerRef.current) triggerRef.current.focus();
  };

  const goToMonth = (delta) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const monthOptions = MONTHS.map((label, index) => ({ value: index, label }));
  const yearOptions = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const start = Math.min(viewYear, currentYear) - 12;
    const end = Math.max(viewYear, currentYear) + 12;
    const years = [];
    for (let year = end; year >= start; year -= 1) years.push({ value: year, label: String(year) });
    return years;
  }, [viewYear]);

  const gridDays = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1);
    const offset = (first.getDay() + 6) % 7;
    return Array.from({ length: 42 }, (_, index) => new Date(viewYear, viewMonth, 1 - offset + index));
  }, [viewYear, viewMonth]);

  const isDisabled = (iso) => {
    if (mode === 'month') {
      if (min && iso < String(min).slice(0, 7)) return true;
      if (max && iso > String(max).slice(0, 7)) return true;
      return false;
    }
    if (min && iso < String(min).slice(0, 10)) return true;
    if (max && iso > String(max).slice(0, 10)) return true;
    return false;
  };

  const moveActive = (deltaDays) => {
    const next = new Date(activeDate);
    next.setDate(next.getDate() + deltaDays);
    setActiveDate(next);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
    setFocusIso(toISODate(next));
  };

  const handlePanelKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      close({ restoreFocus: true });
      return;
    }
    if (event.key === 'Tab') {
      close();
      return;
    }
    if (mode !== 'date') return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      moveActive(-1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      moveActive(1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      moveActive(-7);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      moveActive(7);
    } else if (event.key === 'PageUp') {
      event.preventDefault();
      moveActive(event.shiftKey ? -365 : -28);
    } else if (event.key === 'PageDown') {
      event.preventDefault();
      moveActive(event.shiftKey ? 365 : 28);
    } else if (event.key === 'Home') {
      event.preventDefault();
      moveActive(-((activeDate.getDay() + 6) % 7));
    } else if (event.key === 'End') {
      event.preventDefault();
      moveActive(6 - ((activeDate.getDay() + 6) % 7));
    }
  };

  const display = formatValue(currentValue, mode) || placeholder || (mode === 'month' ? 'Select month' : 'Select date');
  const rootClasses = [
    'mint-calendar-control',
    fullWidth ? 'mint-calendar-control--full' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const footer = (
    <div className="mint-calendar-control__footer">
      <button
        type="button"
        className="mint-calendar-control__footer-btn"
        onClick={() => {
          const today = new Date();
          const next = mode === 'month' ? toISOMonth(today) : toISODate(today);
          emit(next);
          close({ restoreFocus: true });
        }}
      >
        Today
      </button>
      {clearable && (
        <button
          type="button"
          className="mint-calendar-control__footer-btn"
          onClick={() => {
            emit('');
            close({ restoreFocus: true });
          }}
        >
          Clear
        </button>
      )}
      <button
        type="button"
        className="mint-calendar-control__footer-btn mint-calendar-control__footer-btn--accent"
        onClick={() => close({ restoreFocus: true })}
      >
        Done
      </button>
    </div>
  );

  return (
    <div className={rootClasses} ref={rootRef}>
      <button
        type="button"
        id={id}
        name={name}
        className={`mint-calendar-control__trigger ${open ? 'is-open' : ''}`}
        onClick={() => (open ? close() : setOpen(true))}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel}
      >
        <CalendarIcon />
        <span className={`mint-calendar-control__value ${display === placeholder ? 'is-placeholder' : ''}`}>
          {display}
        </span>
        <svg className="mint-calendar-control__chevron" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="m5.5 7.5 4.5 4.5 4.5-4.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div className="mint-calendar-control__panel" role="dialog" aria-label={ariaLabel || 'Choose date'} onKeyDown={handlePanelKeyDown}>
          <div className="mint-calendar-control__header">
            <button type="button" className="mint-calendar-control__nav" onClick={() => goToMonth(-1)} aria-label="Previous month">
              <Chevron direction="left" />
            </button>
            <div className="mint-calendar-control__header-selects">
              <MintSelect
                compact
                options={monthOptions}
                value={viewMonth}
                onChange={(next) => setViewMonth(Number(next))}
                eventStyle={false}
                ariaLabel="Month"
              />
              <MintSelect
                compact
                options={yearOptions}
                value={viewYear}
                onChange={(next) => setViewYear(Number(next))}
                eventStyle={false}
                ariaLabel="Year"
              />
            </div>
            <button type="button" className="mint-calendar-control__nav" onClick={() => goToMonth(1)} aria-label="Next month">
              <Chevron direction="right" />
            </button>
          </div>

          {mode === 'date' ? (
            <>
              <div className="mint-calendar-control__weekdays" aria-hidden="true">
                {WEEKDAYS.map((day) => (
                  <span key={day}>{day}</span>
                ))}
              </div>
              <div className="mint-calendar-control__days" role="grid" aria-label="Dates">
                {gridDays.map((date) => {
                  const iso = toISODate(date);
                  const outside = date.getMonth() !== viewMonth;
                  const selected = currentValue === iso;
                  const today = iso === toISODate(new Date());
                  const active = iso === toISODate(activeDate);
                  const blocked = isDisabled(iso);
                  return (
                    <button
                      key={iso}
                      ref={(node) => {
                        dayRefs.current[iso] = node;
                      }}
                      type="button"
                      role="gridcell"
                      tabIndex={active ? 0 : -1}
                      disabled={blocked}
                      className={[
                        'mint-calendar-control__day',
                        outside ? 'is-outside' : '',
                        selected ? 'is-selected' : '',
                        today ? 'is-today' : '',
                        active ? 'is-active' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      aria-label={new Intl.DateTimeFormat(undefined, { dateStyle: 'full' }).format(date)}
                      aria-selected={selected}
                      onClick={() => {
                        emit(iso);
                        close({ restoreFocus: true });
                      }}
                    >
                      {date.getDate()}
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="mint-calendar-control__months" role="grid" aria-label="Months">
              {MONTHS.map((label, index) => {
                const iso = `${viewYear}-${pad(index + 1)}`;
                const selected = currentValue === iso;
                const blocked = isDisabled(iso);
                return (
                  <button
                    key={iso}
                    type="button"
                    role="gridcell"
                    disabled={blocked}
                    className={`mint-calendar-control__month ${selected ? 'is-selected' : ''}`}
                    aria-selected={selected}
                    onClick={() => {
                      emit(iso);
                      close({ restoreFocus: true });
                    }}
                  >
                    {label.slice(0, 3)}
                  </button>
                );
              })}
            </div>
          )}

          {footer}
        </div>
      )}
    </div>
  );
}
