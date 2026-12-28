import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// This folder is outside test/ because `node --test` runs every file in there.

const root = fs.mkdtempSync(path.join(os.tmpdir(), "tesso-test-"));
process.on("exit", () => fs.rmSync(root, { recursive: true, force: true, maxRetries: 3 }));

/** An empty folder that is deleted when the test file finishes. */
export function tempDir() {
  return fs.mkdtempSync(path.join(root, "project-"));
}

/** Stand-ins for stdout and stderr that keep what the CLI writes. */
export function capture() {
  let out = "";
  let err = "";
  return {
    stdout: { write: (chunk) => { out += chunk; } },
    stderr: { write: (chunk) => { err += chunk; } },
    text: () => out,
    error: () => err,
  };
}
