/** The part of webpack's loader API these loaders use. Turbopack implements it too. */
export interface LoaderContext<Options = unknown> {
  resourcePath: string;
  /** The app's directory, which is not always the one Next.js was started from. */
  rootContext: string;
  getOptions(): Options;
  addDependency(file: string): void;
  async(): (error: unknown, code?: string) => void;
  callback(error: unknown, code?: string, map?: object | string): void;
}
