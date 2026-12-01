import React, { useEffect, useRef, useState } from 'react';
import './mint-controls.css';

function Chevron({ open }) {
  return (
    <svg
      className={`mint-menu-control__chevron ${open ? 'is-open' : ''}`}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      <path d="m5.5 7.5 4.5 4.5 4.5-4.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Compact action dropdown for import/export/share menus. */
export default function MintMenu({
  label,
  items = [],
  align = 'right',
  className = '',
  triggerClassName = '',
  ariaLabel,
  showChevron = true,
}) {
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const itemRefs = useRef([]);
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(0);

  useEffect(() => {
    if (!open) return undefined;
    const handlePointerDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [open]);

  const close = ({ restoreFocus = false } = {}) => {
    setOpen(false);
    if (restoreFocus && triggerRef.current) triggerRef.current.focus();
  };

  const runItem = (item) => {
    if (item.disabled) return;
    if (item.onClick) item.onClick();
    close({ restoreFocus: true });
  };

  const activeIndices = items
    .map((item, index) => (!item.disabled && !item.divider ? index : -1))
    .filter((index) => index >= 0);

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        setHighlighted(activeIndices[0] ?? 0);
        setOpen(true);
      } else if (activeIndices.length) {
        const step = event.key === 'ArrowDown' ? 1 : -1;
        const position = Math.max(activeIndices.indexOf(highlighted), 0);
        const nextPosition = (position + step + activeIndices.length) % activeIndices.length;
        setHighlighted(activeIndices[nextPosition]);
      }
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      if (!open) {
        event.preventDefault();
        setOpen(true);
      }
      return;
    }
    if (event.key === 'Escape') {
      if (open) {
        event.preventDefault();
        close({ restoreFocus: true });
      }
      return;
    }
    if (event.key === 'Tab' && open) close();
  };

  return (
    <div
      className={`mint-menu-control mint-menu-control--${align} ${className}`}
      ref={rootRef}
      onKeyDown={handleKeyDown}
    >
      <button
        type="button"
        ref={triggerRef}
        className={`mint-menu-control__trigger ${triggerClassName}`}
        onClick={() => (open ? close() : setOpen(true))}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={ariaLabel}
      >
        {label}
        {showChevron ? <Chevron open={open} /> : null}
      </button>

      {open && (
        <div className="mint-menu-control__panel" role="menu" aria-label={ariaLabel}>
          {items.map((item, index) => {
            if (item.divider) {
              return <div key={`divider-${index}`} className="mint-menu-control__divider" role="separator" />;
            }
            const content = (
              <>
                {item.icon ? <span className="mint-menu-control__icon">{item.icon}</span> : null}
                <span>{item.label}</span>
              </>
            );
            const itemClass = [
              'mint-menu-control__item',
              item.disabled ? 'is-disabled' : '',
              index === highlighted ? 'is-highlighted' : '',
            ]
              .filter(Boolean)
              .join(' ');

            if (item.href) {
              return (
                <a
                  key={item.label || index}
                  ref={(node) => {
                    itemRefs.current[index] = node;
                  }}
                  className={itemClass}
                  href={item.href}
                  download={item.download}
                  role="menuitem"
                  tabIndex={-1}
                  onMouseEnter={() => setHighlighted(index)}
                  onClick={() => close()}
                >
                  {content}
                </a>
              );
            }
            return (
              <button
                key={item.label || index}
                type="button"
                ref={(node) => {
                  itemRefs.current[index] = node;
                }}
                className={itemClass}
                disabled={item.disabled}
                role="menuitem"
                tabIndex={-1}
                onMouseEnter={() => !item.disabled && setHighlighted(index)}
                onClick={() => runItem(item)}
              >
                {content}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
