"use client";

import { useCallback, useRef, useState } from "react";
import { finishUpload, startUpload, type StartUpload } from "./actions";

export type UploadItem = {
  localId: string;
  name: string;
  size: number;
  type: string;
  progress: number; // 0..1
  status: "uploading" | "ready" | "error";
  fileId?: string;
  error?: string;
};

/**
 * Upload files straight to storage with progress:
 * reserve (server action) → PUT the bytes (XHR) → confirm (server action).
 */
export function useUploads(purpose: StartUpload["purpose"], target?: string) {
  const [items, setItems] = useState<UploadItem[]>([]);
  const xhrs = useRef(new Map<string, XMLHttpRequest>());

  const patch = (localId: string, p: Partial<UploadItem>) =>
    setItems((list) => list.map((i) => (i.localId === localId ? { ...i, ...p } : i)));

  const add = useCallback(
    (files: FileList | File[]) => {
      for (const file of Array.from(files)) {
        const localId = crypto.randomUUID();
        const type = file.type || "application/octet-stream";
        setItems((list) => [
          ...list,
          { localId, name: file.name, size: file.size, type, progress: 0, status: "uploading" },
        ]);
        void (async () => {
          const started = await startUpload({
            purpose,
            target,
            name: file.name,
            size: file.size,
            type,
          }).catch(() => ({ error: "Couldn't start the upload." }));
          if ("error" in started) return patch(localId, { status: "error", error: started.error });

          const ok = await new Promise<boolean>((resolve) => {
            const xhr = new XMLHttpRequest();
            xhrs.current.set(localId, xhr);
            xhr.open("PUT", started.url);
            for (const [k, v] of Object.entries(started.headers)) xhr.setRequestHeader(k, v);
            xhr.upload.onprogress = (e) =>
              e.lengthComputable && patch(localId, { progress: e.loaded / e.total });
            xhr.onload = () => resolve(xhr.status >= 200 && xhr.status < 300);
            xhr.onerror = xhr.onabort = () => resolve(false);
            xhr.send(file);
          });
          xhrs.current.delete(localId);
          if (!ok) return patch(localId, { status: "error", error: "Upload failed." });

          const done = await finishUpload(started.fileId).catch(() => ({
            error: "Couldn't finish the upload.",
          }));
          if ("error" in done) return patch(localId, { status: "error", error: done.error });
          patch(localId, { status: "ready", progress: 1, fileId: started.fileId });
        })();
      }
    },
    [purpose, target],
  );

  const remove = useCallback((localId: string) => {
    xhrs.current.get(localId)?.abort();
    setItems((list) => list.filter((i) => i.localId !== localId));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  return {
    items,
    add,
    remove,
    clear,
    readyIds: items.filter((i) => i.status === "ready").map((i) => i.fileId!),
    busy: items.some((i) => i.status === "uploading"),
  };
}
