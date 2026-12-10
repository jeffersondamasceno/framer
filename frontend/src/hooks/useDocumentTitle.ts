import { useEffect } from 'react';

export const SITE_NAME = 'Framer';

export type DocumentTitleLayer = 'page' | 'overlay';

interface TitleEntry {
  id: number;
  layer: DocumentTitleLayer;
  title: string;
}

const LAYER_PRIORITY: Record<DocumentTitleLayer, number> = {
  page: 0,
  overlay: 1,
};

const entries: TitleEntry[] = [];
let nextId = 0;

export function formatDocumentTitle(title?: string | null): string {
  const trimmed = title?.trim();
  return trimmed ? `${trimmed} | ${SITE_NAME}` : SITE_NAME;
}

function applyDocumentTitle() {
  let active: TitleEntry | undefined;
  for (const entry of entries) {
    if (
      !active ||
      LAYER_PRIORITY[entry.layer] >= LAYER_PRIORITY[active.layer]
    ) {
      active = entry;
    }
  }
  document.title = formatDocumentTitle(active?.title);
}

export function useDocumentTitle(
  title: string | null | undefined,
  layer: DocumentTitleLayer = 'page'
) {
  useEffect(() => {
    if (title === null || title === undefined) return;

    const entry: TitleEntry = { id: nextId++, layer, title };
    entries.push(entry);
    applyDocumentTitle();

    return () => {
      const index = entries.findIndex((item) => item.id === entry.id);
      if (index !== -1) entries.splice(index, 1);
      applyDocumentTitle();
    };
  }, [title, layer]);
}
