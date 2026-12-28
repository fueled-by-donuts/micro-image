import cx from "classnames";
import React from "react";

interface SegmentedProps<Value extends string | number> {
  /** Read out by a screen reader. Shown too, unless `labelHidden`. */
  label: string;
  labelHidden?: boolean;
  options: ReadonlyArray<{ value: Value; label: string }>;
  value: Value;
  onChange: (value: Value) => void;
  labelClassName?: string;
  /** Two options to a line on a phone, for names too long to share one. */
  paired?: boolean;
}

/** One choice out of a few. Native radios, so the arrow keys work. */
export function Segmented<Value extends string | number>({
  label,
  labelHidden = false,
  options,
  value,
  onChange,
  labelClassName,
  paired = false,
}: SegmentedProps<Value>) {
  const name = React.useId();
  // not a fieldset: Safari draws a legend above the options, also when it floats
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cx(
        "flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1",
        paired && "max-sm:w-full"
      )}
    >
      {!labelHidden && (
        <span aria-hidden="true" className={cx("text-sm text-muted", labelClassName)}>
          {label}
        </span>
      )}
      <div
        className={cx(
          "flex max-w-full overflow-x-auto rounded-md border border-line bg-well p-0.5",
          paired && "max-sm:grid max-sm:w-full max-sm:grid-cols-2"
        )}
      >
        {options.map((option) => (
          <label key={option.value} className="relative shrink-0 cursor-pointer">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="peer absolute inset-0 cursor-pointer appearance-none rounded-sm focus-visible:-outline-offset-1"
            />
            <span
              className={cx(
                "flex h-8 items-center justify-center rounded-sm px-3 text-sm whitespace-nowrap text-muted transition-colors duration-150 peer-checked:bg-ink peer-checked:font-medium peer-checked:text-paper hover:text-ink peer-checked:hover:text-paper pointer-coarse:h-10 pointer-coarse:min-w-10",
                paired && "max-sm:px-1"
              )}
            >
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  /** How the value reads: `412 px`. */
  format: (value: number) => string;
  className?: string;
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  format,
  className,
}: SliderProps) {
  return (
    <label className={cx("block", className)}>
      <span className="flex items-baseline justify-between gap-4 text-sm text-muted">
        {label}
        {/* a screen reader gets it from the slider */}
        <span aria-hidden="true" className="spec text-ink">
          {format(value)}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={format(value)}
        onChange={(event) => onChange(Number(event.target.value))}
        className="range block"
        style={{ "--fill": `${((value - min) / (max - min)) * 100}%` } as React.CSSProperties}
      />
    </label>
  );
}

export function Button({
  children,
  onClick,
  disabled,
  tone = "plain",
}: React.PropsWithChildren<{
  onClick: () => void;
  disabled?: boolean;
  /** `play` is for a button that runs something again. */
  tone?: "plain" | "play";
}>) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cx(
        "inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border bg-panel px-3.5 text-sm font-medium transition-[background-color,border-color,scale] duration-150 active:scale-[0.97] disabled:cursor-default disabled:opacity-50 disabled:active:scale-100 pointer-coarse:h-11",
        tone === "play"
          ? "border-signal enabled:hover:bg-signal-soft"
          : "border-line-strong enabled:hover:border-muted"
      )}
    >
      {tone === "play" && (
        <svg viewBox="0 0 8 10" className="h-2.5 w-2 fill-signal" aria-hidden="true">
          <path d="M0 0v10l8-5z" />
        </svg>
      )}
      {children}
    </button>
  );
}
