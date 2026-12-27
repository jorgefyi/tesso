/**
 * Run an edit on LF text and give the result the source's own line endings.
 * Git checks files out with CRLF on many Windows machines.
 */
export function editLines(source, edit) {
  const next = edit(toLf(source));
  return source.includes("\r\n") ? next.replace(/\n/g, "\r\n") : next;
}

export function toLf(text) {
  return text.replace(/\r\n/g, "\n");
}

/** Blank out matches with spaces, so indexes still point into the original text. */
export function blank(text, pattern) {
  return text.replace(pattern, (match) => match.replace(/[^\n]/g, " "));
}
