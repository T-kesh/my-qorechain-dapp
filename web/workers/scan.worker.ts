import {
  createReport,
  validateFiles,
  type SourceFile,
} from "../../scanner/src/report";
self.onmessage = async (
  event: MessageEvent<{ files: SourceFile[]; target: string }>,
) => {
  try {
    validateFiles(event.data.files);
    self.postMessage({
      bundle: await createReport(event.data.files, event.data.target),
    });
  } catch (error) {
    self.postMessage({
      error: error instanceof Error ? error.message : "Local scan failed.",
    });
  }
};
