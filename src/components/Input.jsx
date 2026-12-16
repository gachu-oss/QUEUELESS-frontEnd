export default function Input({
  id,
  label,
  type = 'text',
  value,
  onChange,
  placeholder,
  required = false,
  disabled = false,
  error = '',
  helperText = '',
  className = '',
  inputClassName = '',
  ...rest
}) {
  const inputId = id || rest.name;
  const describedBy = error
    ? `${inputId}-error`
    : helperText
      ? `${inputId}-helper`
      : undefined;

  return (
    <div className={className}>
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          {label}
        </label>
      )}
      <input
        id={inputId}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none disabled:bg-gray-100 disabled:text-gray-500 ${
          error
            ? 'border-red-400 focus:border-red-600'
            : 'border-gray-300 focus:border-brand-green'
        } ${inputClassName}`}
        {...rest}
      />
      {error && (
        <p id={`${inputId}-error`} role="alert" className="text-xs text-red-600 mt-1">
          {error}
        </p>
      )}
      {!error && helperText && (
        <p id={`${inputId}-helper`} className="text-xs text-gray-500 mt-1">
          {helperText}
        </p>
      )}
    </div>
  );
}
