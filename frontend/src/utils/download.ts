/** Save a downloaded file to the user's device. */
export function saveFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  // Give the browser a moment before the URL is released.
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
