/**
 * Save text as a file on the viewer's device. The file is made in the page from a Blob:
 * nothing is requested from anywhere. Call it from a click handler.
 */
export function saveFile(doc: Document, scratch: Node & ParentNode, filename: string, content: string, type: string): boolean {
  const view = doc.defaultView;
  if (!view || typeof view.Blob !== 'function' || !view.URL || typeof view.URL.createObjectURL !== 'function') return false;
  let url = '';
  try {
    url = view.URL.createObjectURL(new view.Blob([content], { type }));
    const link = doc.createElement('a');
    link.className = 'fl-clip';
    link.setAttribute('aria-hidden', 'true');
    link.tabIndex = -1;
    link.href = url;
    link.download = filename.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-').slice(0, 120) || 'lens.txt';
    scratch.append(link);
    link.click();
    link.remove();
    return true;
  } catch {
    return false;
  } finally {
    // The download has its own reference by now.
    if (url !== '') view.setTimeout(() => view.URL.revokeObjectURL(url), 1000);
  }
}

/** A file name for a brief, from the view's title. */
export function briefFilename(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `${slug || 'lens'}-brief.txt`;
}

/** A file name for a picture of a chart, from its title. */
export function imageFilename(title: string, extension: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `${slug || 'chart'}.${extension}`;
}
