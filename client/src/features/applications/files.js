// Browser helpers for files from the API (CV PDF, CSV export).

/** Save a Blob under `fileName` (used for "Export CSV"). */
export function downloadBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/**
 * Open a PDF that has to be fetched with the token in a new tab. The tab is opened before the request,
 * inside the click, so pop-up blockers allow it; it is closed again if the request fails.
 */
export async function openPdfInNewTab(load) {
  const tab = window.open('', '_blank');
  try {
    const url = URL.createObjectURL(await load());
    if (tab) tab.location.href = url;
    else window.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (e) {
    tab?.close();
    throw e;
  }
}
