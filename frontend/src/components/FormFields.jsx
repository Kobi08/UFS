export function Field({
  label,
  name,
  value,
  onChange,
  options,
  type = "text",
  required = true,
  ...props
}) {
  return (
    <label>
      {label}
      {options ? (
        <select
          name={name}
          value={value ?? ""}
          required={required}
          onChange={(e) => onChange(e.target.value)}
          {...props}
        >
          {options.map((o) => (
            <option
              key={typeof o === "string" ? o : o.value}
              value={typeof o === "string" ? o : o.value}
            >
              {typeof o === "string" ? o : o.label}
            </option>
          ))}
        </select>
      ) : type === "textarea" ? (
        <textarea
          name={name}
          value={value ?? ""}
          required={required}
          onChange={(e) => onChange(e.target.value)}
          {...props}
        />
      ) : (
        <input
          name={name}
          type={type}
          value={value ?? ""}
          required={required}
          onChange={(e) => onChange(e.target.value)}
          {...props}
        />
      )}
    </label>
  );
}
