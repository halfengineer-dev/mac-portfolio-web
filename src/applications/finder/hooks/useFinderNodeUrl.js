import { useEffect, useState } from "react";
import { useFinderStore } from "../store/finderStore.js";

export function useResolvedNodeUrl(node) {
  const resolveBlobUrl = useFinderStore((s) => s.resolveBlobUrl);
  const [blobEntry, setBlobEntry] = useState({ blobKey: null, url: null });

  const blobKey = node?.blobKey || null;

  useEffect(() => {
    let active = true;
    if (!blobKey || node?.assetUrl) return undefined;
    resolveBlobUrl(blobKey).then((resolved) => {
      if (active) {
        setBlobEntry({ blobKey, url: resolved });
      }
    });
    return () => {
      active = false;
    };
  }, [blobKey, node?.assetUrl, resolveBlobUrl]);

  if (!node) return null;
  if (node.assetUrl) return node.assetUrl;
  if (blobKey && blobEntry.blobKey === blobKey) return blobEntry.url;
  return node.href || null;
}

export function formatFinderDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return (
    d.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    }) +
    " at " +
    d.toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit",
    })
  );
}
