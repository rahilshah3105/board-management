import { Search } from 'lucide-react';

const SearchInput = ({
  value,
  onChange,
  onClear,
  placeholder = 'Search...',
  className = 'form-control',
  containerStyle = {},
  inputStyle = {},
  searchIconStyle = {},
  clearButtonStyle = {},
  ...rest
}) => {
  const handleClear = () => {
    if (onClear) {
      onClear();
      return;
    }

    if (typeof onChange === 'function') {
      onChange({ target: { value: '' } });
    }
  };

  return (
    <div style={{ position: 'relative', width: '100%', ...containerStyle }}>
      <Search
        size={16}
        style={{
          position: 'absolute',
          left: '12px',
          top: '50%',
          transform: 'translateY(-50%)',
          color: 'var(--text-secondary)',
          ...searchIconStyle,
        }}
      />
      <input
        type="text"
        className={className}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        style={{ paddingLeft: '2.5rem', paddingRight: value ? '2.5rem' : '0.75rem', ...inputStyle }}
        {...rest}
      />
      {value && (
        <button
          type="button"
          onClick={handleClear}
          title="Clear"
          aria-label="Clear search"
          style={{
            position: 'absolute',
            right: '8px',
            top: '50%',
            transform: 'translateY(-50%)',
            background: 'transparent',
            border: 'none',
            color: 'var(--text-secondary)',
            fontSize: '1.1rem',
            cursor: 'pointer',
            lineHeight: 1,
            ...clearButtonStyle,
          }}
        >
          ×
        </button>
      )}
    </div>
  );
};

export default SearchInput;