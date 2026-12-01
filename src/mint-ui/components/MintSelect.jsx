import React, { useEffect, useMemo, useRef, useState } from 'react';
import './mint-controls.css';

function normalizeOptions(options, children) {
  const source = Array.isArray(options)
    ? options
    : React.Children.toArray(children).map((child) => {
        if (!React.isValidElement(child)) {
          return { value: child, label: String(child) };
        }
        const props = child.props || {};
        const label = props.children ?? props.label ?? props.value ?? '';
        return { value: props.value ?? label, label: String(label) };
      });

  return source
    .filter((option) => option !== null && option !== undefined && option !== false)
    .map((option) => {
      if (typeof option === 'string' || typeof option === 'number') {
        return { value: option, label: String(option) };
      }
      const value = Object.prototype.hasOwnProperty.call(option, 'value') ? option.value : option.label;
      return { ...option, value, label: String(option.label ?? value ?? '') };
    });
}

function Chevron({ open }) {
  return (
    <svg
      className={`mint-select-control__chevron ${open ? 'is-open' : ''}`}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      <path d="m5.5 7.5 4.5 4.5 4.5-4.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Check() {
  return (
    <svg className="mint-select-control__check" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="m4.5 10.2 3.3 3.3 7.7-7.7" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Full custom listbox. Emits a native-like event by default so it can drop into
 * existing `onChange={(e) => setX(e.target.value)}` call sites. Pass
 * `eventStyle={false}` to receive `(value, option)` instead.
 */
export default function MintSelect({
  options,
  children,
  value,
  defaultValue,
  onChange,
  name,
  id,
  placeholder = 'Select…',
  disabled = false,
  searchable = false,
  eventStyle = true,
  fullWidth = false,
  compact = false,
  className = '',
  panelClassName = '',
  maxMenuHeight = 280,
  ariaLabel,
  renderOption,
  onAddNew,
  addNewLabel = 'Add new',
}) {
  const normalized = useMemo(() => normalizeOptions(options, children), [options, children]);
  const currentValue = value !== undefined ? value : defaultValue;
  const selectedIndex = normalized.findIndex((option) => String(option.value) === String(currentValue));
  const selected = selectedIndex >= 0 ? normalized[selectedIndex] : null;

  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const searchRef = useRef(null);
  const optionRefs = useRef([]);
  const listIdRef = useRef(`mint-select-${Math.random().toString(36).slice(2, 10)}`);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlighted, setHighlighted] = useState(selectedIndex >= 0 ? selectedIndex : 0);

  const visibleOptions = useMemo(() => {
    if (!searchable || !query.trim()) return normalized;
    const needle = query.trim().toLowerCase();
    return normalized.filter(
      (option) =>
        option.label.toLowerCase().includes(needle) ||
        String(option.value).toLowerCase().includes(needle),
    );
  }, [normalized, query, searchable]);

  const activeIndex = Math.min(highlighted, Math.max(visibleOptions.length - 1, 0));
  const activeOption = visibleOptions[activeIndex];
  const activeOptionId = activeOption ? `${listIdRef.current}-option-${activeIndex}` : undefined;

  useEffect(() => {
    if (!open) return undefined;
    const handlePointerDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (searchable && searchRef.current) {
      searchRef.current.focus();
    } else if (triggerRef.current) {
      triggerRef.current.focus();
    }
  }, [open, searchable]);

  useEffect(() => {
    if (!open) return;
    const node = optionRefs.current[activeIndex];
    if (node && typeof node.scrollIntoView === 'function') {
      node.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex, open]);

  const emitChange = (option) => {
    if (!option || option.disabled) return;
    if (eventStyle) {
      onChange?.({ target: { value: option.value, name: name || '' } }, option);
    } else {
      onChange?.(option.value, option);
    }
  };

  const openMenu = () => {
    if (disabled || normalized.length === 0) return;
    setQuery('');
    setHighlighted(selectedIndex >= 0 ? selectedIndex : 0);
    setOpen(true);
  };

  const closeMenu = ({ restoreFocus = false } = {}) => {
    setOpen(false);
    setQuery('');
    if (restoreFocus && triggerRef.current) triggerRef.current.focus();
  };

  const selectAt = (index) => {
    const option = visibleOptions[index];
    if (!option || option.disabled) return;
    emitChange(option);
    closeMenu({ restoreFocus: true });
  };

  const moveHighlight = (next) => {
    if (!visibleOptions.length) return;
    let index = next;
    const max = visibleOptions.length - 1;
    for (let guard = 0; guard <= max; guard += 1) {
      if (!visibleOptions[index]?.disabled) break;
      index = index < 0 ? max : index > max ? 0 : index + (next < 0 ? -1 : 1);
    }
    setHighlighted(Math.max(0, Math.min(max, index)));
  };

  const handleTriggerKeyDown = (event) => {
    if (disabled) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        openMenu();
      } else {
        moveHighlight(activeIndex + (event.key === 'ArrowDown' ? 1 : -1));
      }
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (open) selectAt(activeIndex);
      else openMenu();
      return;
    }
    if (event.key === 'Escape' || event.key === 'Tab') {
      if (open) closeMenu({ restoreFocus: event.key === 'Escape' });
      return;
    }
    if (event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
      const needle = event.key.toLowerCase();
      const found = normalized.findIndex((option) => String(option.label).toLowerCase().startsWith(needle));
      if (found >= 0) {
        event.preventDefault();
        if (!open) {
          setHighlighted(found);
          setOpen(true);
        } else {
          setHighlighted(found);
        }
      }
    }
  };

  const handleSearchKeyDown = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      moveHighlight(activeIndex + 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      moveHighlight(activeIndex - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      moveHighlight(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      moveHighlight(visibleOptions.length - 1);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (activeOption) selectAt(activeIndex);
      else if (onAddNew && query.trim()) onAddNew(query.trim());
    } else if (event.key === 'Escape') {
      event.preventDefault();
      closeMenu({ restoreFocus: true });
    } else if (event.key === 'Tab') {
      closeMenu();
    }
  };

  const renderContent = (option) => {
    if (renderOption) return renderOption(option);
    return (
      <>
        {option.icon ? <span className="mint-select-control__icon">{option.icon}</span> : null}
        <span className="mint-select-control__text">{option.label}</span>
      </>
    );
  };

  const rootClasses = [
    'mint-select-control',
    fullWidth ? 'mint-select-control--full' : '',
    compact ? 'mint-select-control--compact' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={rootClasses} ref={rootRef}>
      <button
        type="button"
        id={id}
        name={name}
        className={`mint-select-control__trigger ${open ? 'is-open' : ''}`}
        onClick={() => (open ? closeMenu() : openMenu())}
        onKeyDown={handleTriggerKeyDown}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listIdRef.current : undefined}
        aria-activedescendant={open && !searchable ? activeOptionId : undefined}
        aria-label={ariaLabel}
      >
        <span className={`mint-select-control__value ${selected ? '' : 'is-placeholder'}`}>
          {selected ? renderContent(selected) : placeholder}
        </span>
        <Chevron open={open} />
      </button>

      {open && (
        <div
          className={`mint-select-control__panel ${panelClassName}`}
          id={listIdRef.current}
          role="listbox"
          aria-label={ariaLabel}
          style={{ maxHeight: typeof maxMenuHeight === 'number' ? `${maxMenuHeight}px` : maxMenuHeight }}
        >
          {searchable && (
            <div className="mint-select-control__search">
              <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <circle cx="8.6" cy="8.6" r="5.1" stroke="currentColor" strokeWidth="1.6" />
                <path d="m12.4 12.4 3.9 3.9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
              <input
                ref={searchRef}
                type="text"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setHighlighted(0);
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search…"
                aria-label={ariaLabel ? `${ariaLabel} search` : 'Search options'}
                aria-activedescendant={activeOptionId}
                aria-controls={listIdRef.current}
              />
            </div>
          )}

          <div className="mint-select-control__options" role="presentation">
            {visibleOptions.map((option, index) => {
              const isSelected = String(option.value) === String(currentValue);
              return (
                <button
                  key={`${String(option.value)}-${index}`}
                  type="button"
                  ref={(node) => {
                    optionRefs.current[index] = node;
                  }}
                  id={`${listIdRef.current}-option-${index}`}
                  role="option"
                  aria-selected={isSelected}
                  aria-disabled={!!option.disabled}
                  tabIndex={-1}
                  className={[
                    'mint-select-control__option',
                    isSelected ? 'is-selected' : '',
                    index === activeIndex ? 'is-highlighted' : '',
                    option.tone ? `mint-select-control__option--${option.tone}` : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onMouseEnter={() => !option.disabled && setHighlighted(index)}
                  onClick={() => selectAt(index)}
                >
                  {renderContent(option)}
                  {isSelected ? <Check /> : null}
                </button>
              );
            })}

            {!visibleOptions.length && (
              <div className="mint-select-control__empty">No options found</div>
            )}
          </div>

          {onAddNew && (
            <button
              type="button"
              className="mint-select-control__add"
              onClick={() => {
                onAddNew(query.trim());
                closeMenu();
              }}
            >
              <span aria-hidden="true">＋</span> {query.trim() ? `${addNewLabel} “${query.trim()}”` : addNewLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
