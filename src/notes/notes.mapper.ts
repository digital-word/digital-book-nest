import {
  Prisma,
  NoteStatus as PrismaNoteStatus,
  NotePermission as PrismaNotePermission,
} from '@prisma/client';
import {
  Content,
  NoteDetail,
  NoteItem,
  NoteStatus,
  NotePermission,
} from './interfaces/note.interface';

export const NOTE_LIST_SELECT = {
  id: true,
  title: true,
  isFavorite: true,
  status: true,
  permissions: true,
  version: true,
  createdAt: true,
  updatedAt: true,
  noteTags: {
    select: {
      tag: { select: { name: true } },
    },
  },
  noteCategories: {
    select: {
      category: { select: { name: true } },
    },
  },
} satisfies Prisma.NoteSelect;

export const NOTE_DETAIL_INCLUDE = {
  noteTags: {
    select: {
      tag: { select: { name: true } },
    },
  },
  noteCategories: {
    select: {
      category: { select: { name: true } },
    },
  },
} satisfies Prisma.NoteInclude;

export type PrismaNoteListItem = Prisma.NoteGetPayload<{
  select: typeof NOTE_LIST_SELECT;
}>;

export type PrismaNoteDetail = Prisma.NoteGetPayload<{
  include: typeof NOTE_DETAIL_INCLUDE;
}>;

export function toDomainNoteStatus(status: PrismaNoteStatus): NoteStatus {
  return NoteStatus[status.toUpperCase() as keyof typeof NoteStatus];
}

export function toDomainNotePermission(
  permission: PrismaNotePermission,
): NotePermission {
  return NotePermission[
    permission.toUpperCase() as keyof typeof NotePermission
  ];
}

export function toDomainNoteItem(row: PrismaNoteListItem): NoteItem {
  return {
    id: row.id,
    title: row.title,
    isFavorite: row.isFavorite,
    status: toDomainNoteStatus(row.status),
    permissions: toDomainNotePermission(row.permissions),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt ?? undefined,
    tags: row.noteTags.map((nt) => ({ name: nt.tag.name })),
    categories: row.noteCategories.map((nc) => ({ name: nc.category.name })),
  };
}

export function toDomainNoteDetail(row: PrismaNoteDetail): NoteDetail {
  return {
    ...toDomainNoteItem(row),
    content: (row.content as Content | null) ?? undefined,
    searchableText: row.searchableText ?? undefined,
    userUID: row.userUID,
    isDeleted: row.isDeleted,
    deletedAt: row.deletedAt ?? undefined,
    version: row.version ?? undefined,
  };
}

export function toPrismaNoteStatus(status: NoteStatus): PrismaNoteStatus {
  return PrismaNoteStatus[status as keyof typeof PrismaNoteStatus];
}

export function toPrismaNotePermission(
  permission: NotePermission,
): PrismaNotePermission {
  return PrismaNotePermission[permission as keyof typeof PrismaNotePermission];
}
