export interface FolderNodeRef {
  id: string;
  parent_id: string | null;
}

/**
 * Checks whether moving `folderId` under `destinationParentId` would create
 * a circular parent-child relationship.
 */
export function wouldCreateFolderCycle(
  folderId: string,
  destinationParentId: string | null,
  folders: FolderNodeRef[],
): boolean {
  if (!destinationParentId) return false;
  if (destinationParentId === folderId) return true;

  const parentById = new Map<string, string | null>();
  for (const folder of folders) {
    parentById.set(folder.id, folder.parent_id);
  }

  const visited = new Set<string>();
  let cursor: string | null | undefined = destinationParentId;

  while (cursor) {
    if (cursor === folderId) return true;
    if (visited.has(cursor)) return true;
    visited.add(cursor);
    cursor = parentById.get(cursor) ?? null;
  }

  return false;
}
