import cx from "classnames";
import React from "react";

interface ScrollProps {
  as?: "div" | "pre";
  className?: string;
}

/**
 * Content that can be wider than its column. It takes focus, because the arrow keys
 * scroll only what has it.
 */
export default function Scroll({
  as: Element = "div",
  className,
  children,
}: React.PropsWithChildren<ScrollProps>) {
  return (
    <Element tabIndex={0} className={cx("overflow-x-auto", className)}>
      {children}
    </Element>
  );
}
