import React from "react";
import { withFormat } from "./download";
import { useServedFormat } from "./use-screen";

export type FileSizes =
  | { status: "measuring" }
  | { status: "failed" }
  /** A size is undefined when the server did not send one. */
  | { status: "measured"; original?: number; file?: number };

/**
 * The size of the file a browser got and of the photo it was cut from. The docs
 * server asks for both, because a page can't read the size of another origin's file.
 */
export function useFileSizes(originalSrc: string, currentSrc: string | undefined): FileSizes {
  const format = useServedFormat();
  const [answer, setAnswer] = React.useState<{ key: string; sizes: FileSizes }>();
  const key = currentSrc && `${originalSrc} ${withFormat(currentSrc, format)}`;

  React.useEffect(() => {
    if (!currentSrc || !key) return;
    let stale = false;
    const settle = (sizes: FileSizes) => {
      if (!stale) setAnswer({ key, sizes });
    };

    const params = new URLSearchParams({
      originalSrc,
      currentSrc: withFormat(currentSrc, format),
    });
    fetch(`/api/meta?${params}`)
      .then(async (response) => {
        if (!response.ok) throw new Error(`/api/meta answered ${response.status}`);
        const { original, processed } = await response.json();
        // the endpoint reports a missing length as 0
        settle({
          status: "measured",
          original: original.contentLength || undefined,
          file: processed.contentLength || undefined,
        });
      })
      .catch(() => settle({ status: "failed" }));

    return () => {
      stale = true;
    };
  }, [originalSrc, currentSrc, format, key]);

  return answer && answer.key === key ? answer.sizes : { status: "measuring" };
}
