interface SearchBoxProps {
  value: string;
  onChange(value: string): void;
  placeholder: string;
  label?: string;
}

export function SearchBox({ value, onChange, placeholder, label = 'Buscar' }: SearchBoxProps) {
  return (
    <div className="search">
      <label className="sr-only" htmlFor="search">
        {label}
      </label>
      <input
        id="search"
        type="search"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        autoComplete="off"
      />
    </div>
  );
}
