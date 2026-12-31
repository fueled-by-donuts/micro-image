/**
 * What `@micro-image/next/server` is outside a server component. It fails as it renders
 * and not as it loads, so the error names the component that used it.
 */
export default function Image(): never {
  throw new Error(
    "micro-image: <Image> from @micro-image/next/server works in server components only, and " +
      'this one is in a client component or in the pages router. Import it from "@micro-image/next" ' +
      "there and pass width and height, or render it in a server component and pass it down as children."
  );
}
