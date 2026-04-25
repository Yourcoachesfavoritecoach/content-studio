export type LibraryItemKind = "caption" | "static" | "carousel" | "video";

export type LibraryItem = {
  id: string;
  kind: LibraryItemKind;
  brandId: string;
  brandName: string;
  title: string;
  topic?: string;
  payload: unknown;
  createdAt: string;
};

export type LibraryItemInput = Omit<LibraryItem, "id" | "createdAt">;
