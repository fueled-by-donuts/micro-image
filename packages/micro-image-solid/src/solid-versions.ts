// This package ships its JSX, and the app's own Solid compiler turns it into Solid 1 or Solid 2
// code. The rest of the package uses only what both versions export. What differs is here.
import type { Context, createComponent } from "solid-js";
// @ts-expect-error Solid 2 exports it for @solidjs/web, and leaves it out of its types. Its public
// `isHydrating()` reads the same two fields, but Solid 1 has no such export to import.
import { sharedConfig } from "solid-js";

/** What a component returns: `JSX.Element` in Solid 1, `Element` in Solid 2. */
export type Rendered = ReturnType<typeof createComponent>;

type ProviderComponent<Value> = (props: { value: Value; children: Rendered }) => Rendered;

/** Solid 2 renders the context itself. Solid 1 keeps the component on `Provider`. */
export function providerOf<Value>(context: Context<Value>) {
  const { Provider } = context as unknown as { Provider?: ProviderComponent<Value> };
  return Provider ?? (context as unknown as ProviderComponent<Value>);
}

interface HydrationState {
  /** Solid 1: set while hydrating. */
  context?: object | null;
  done?: boolean;
  /** Solid 2, where `isClaiming` tells apart what a streamed boundary renders anew. */
  hydrating?: boolean;
  isClaiming?: () => boolean;
}

/**
 * Whether the component being created is in the server's HTML: always on the server, and in the
 * browser while Solid takes that HTML over.
 */
export function isInServerHtml(): boolean {
  if (typeof window === "undefined") return true;
  const { context, done, hydrating, isClaiming } = sharedConfig as HydrationState;
  if (hydrating !== undefined) return hydrating && (!isClaiming || isClaiming());
  return Boolean(context) && !done;
}
