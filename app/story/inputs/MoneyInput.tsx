"use client";

/** A USD amount, or a plain whole number with `whole` (no "$"). */
export function MoneyInput({
  id,
  whole = false,
  value,
  placeholder,
  invalid,
  describedBy,
  onChange,
}: {
  id: string;
  whole?: boolean;
  value: string;
  placeholder?: string;
  invalid?: boolean;
  describedBy?: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="relative max-w-xs">
      {!whole && (
        <span className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-2xl font-bold text-purple-900/50">$</span>
      )}
      <input
        id={id}
        inputMode={whole ? "numeric" : "decimal"}
        autoComplete="off"
        autoFocus
        value={value}
        placeholder={placeholder}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        onChange={(e) => onChange(e.target.value.replace(whole ? /[^\d.,\s]/g : /[^\d.,]/g, ""))}
        className={`field py-4 ${whole ? "pl-5" : "pl-11"} text-2xl font-bold ${invalid ? "border-red-500" : ""}`}
      />
    </div>
  );
}
