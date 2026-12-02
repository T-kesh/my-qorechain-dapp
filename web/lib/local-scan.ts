import type { EvidenceBundle, SourceFile } from "../../scanner/src/report";
export function scanLocally(
  files: SourceFile[],
  target: string,
): Promise<EvidenceBundle> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(
      new URL("../workers/scan.worker.ts", import.meta.url),
      { type: "module" },
    );
    const timer = setTimeout(() => {
      worker.terminate();
      reject(new Error("Local scan timed out. Try fewer files."));
    }, 30000);
    worker.onmessage = (event) => {
      clearTimeout(timer);
      worker.terminate();
      event.data.error
        ? reject(new Error(event.data.error))
        : resolve(event.data.bundle);
    };
    worker.onerror = (event) => {
      clearTimeout(timer);
      worker.terminate();
      reject(
        new Error(
          event.message ||
            "The local scanner could not start. Use a modern browser on localhost or HTTPS.",
        ),
      );
    };
    worker.postMessage({ files, target });
  });
}
