"use client";

import Image from "@micro-image/next";
import { useState } from "react";

export function Counter() {
  const [count, setCount] = useState(0);
  return (
    <>
      <div style={{ maxWidth: 480 }}>
        <Image src="./hero.jpg" alt="The same towers, half as wide" objectFit="cover" />
      </div>
      <button type="button" onClick={() => setCount(count + 1)}>
        Clicked {count} times
      </button>
    </>
  );
}
