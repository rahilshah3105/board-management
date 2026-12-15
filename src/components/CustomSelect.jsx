import React, { useCallback } from 'react';
import { MintSelect } from '../mint-ui';
import './CustomSelect.css';

/**
 * Thin compatibility wrapper around the shared Mint select.
 * Renders inline in normal document flow so triggers never drift when
 * sibling cards expand or collapse.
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
  const handleAddNew = useCallback(
    (name) => {
      if (!onAddNew) return;
      onAddNew(String(name || '').trim() || addNewText);
    },
    [addNewText, onAddNew]
  );

  return (
    <div className={`custom-select-wrap ${className}`}>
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
        onAddNew={typeof onAddNew === 'function' ? handleAddNew : undefined}
        addNewLabel={addNewText}
      />
    </div>
  );
};

export default CustomSelect;
