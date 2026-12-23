import React from "react";
import type { PageConfig } from "next";

// static markup and plain links: nothing to hydrate, so ship no JavaScript
export const config: PageConfig = { unstable_runtimeJS: false };

export default function Motivation() {
  return (
    <>
      <h1 className="text-2xl font-bold">Motivation</h1>
    </>
  );
}
