import React from "react";

/** `value` once it has stopped changing, so a drag asks the proxy for one file. */
export function useDebounced<Value>(value: Value, delayMs = 250): Value {
  const [settled, setSettled] = React.useState(value);

  React.useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return settled;
}
