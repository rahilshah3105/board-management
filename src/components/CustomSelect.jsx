import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MintSelect } from '../mint-ui';
import './CustomSelect.css';

/**
 * Thin compatibility wrapper around the shared Mint select.
 * The control is portalled to document.body (like the previous implementation)
 * so option panels are never clipped by cards or scroll containers.
 */
const CustomSelect = ({
  options,
  value,
  onChange,
  placeholder = 'Select an option',
  className = '',
  onAddNew = null,
  addNewText = 'Add New Player',
  searchable = true,
  disabled = false,
}) => {
  const anchorRef = useRef(null);
  const [position, setPosition] = useState(null);

  useLayoutEffect(() => {
    const measure = () => {
      const node = anchorRef.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const next = {
        top: rect.top + window.scrollY,
        left: rect.left + window.scrollX,
        width: rect.width,
      };
      setPosition((prev) =>
        prev && prev.top === next.top && prev.left === next.left && prev.width === next.width ? prev : next
      );
    };

    measure();
    window.addEventListener('resize', measure);
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (observer && anchorRef.current) observer.observe(anchorRef.current);

    return () => {
      window.removeEventListener('resize', measure);
      if (observer) observer.disconnect();
    };
  }, [className]);

  const handleAddNew = useCallback(
    (name) => {
      if (!onAddNew) return;
      onAddNew(String(name || '').trim() || addNewText);
    },
    [addNewText, onAddNew]
  );

  return (
    <>
      <div ref={anchorRef} className={`custom-select-anchor ${className}`} />
      {position && position.width > 0 &&
        createPortal(
          <div
            className="custom-select-portal"
            style={{ position: 'absolute', top: position.top, left: position.left, width: position.width, zIndex: 9999 }}
          >
            <MintSelect
              className="chintamani-select"
              fullWidth
              searchable={searchable}
              disabled={disabled}
              options={options}
              value={value}
              onChange={(next) => onChange?.(next)}
              eventStyle={false}
              placeholder={placeholder}
              onAddNew={handleAddNew}
              addNewLabel={addNewText}
            />
          </div>,
          document.body
        )}
    </>
  );
};

export default CustomSelect;
