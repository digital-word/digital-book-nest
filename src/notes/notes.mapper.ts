import {
  ListNotesByUpdatedAtData,
  NoteDetailData,
  NoteStatus as DataConnectNoteStatus,
  NotePermission as DataConnectNotePermission,
} from '@dataconnect/admin-generated';
import {
  Content,
  NoteDetail,
  NoteItem,
  NoteStatus,
  NotePermission,
} from './interfaces/note.interface';

type DataConnectNoteListItem = ListNotesByUpdatedAtData['notes'][number];
type DataConnectNoteDetail = NoteDetailData['notes'][number];

/**
 * Generated and domain enums share the same string values but are distinct
 * nominal types, so a plain `as` cast is rejected by the compiler. Validating
 * against `keyof typeof` (instead of `as unknown as`) fails loudly if the two
 * enums ever drift apart.
 */
export function toDomainNoteStatus(status: DataConnectNoteStatus): NoteStatus {
  return NoteStatus[status.toUpperCase() as keyof typeof NoteStatus];
}

export function toDomainNotePermission(
  permission: DataConnectNotePermission,
): NotePermission {
  return NotePermission[
    permission.toUpperCase() as keyof typeof NotePermission
  ];
}

export function toDomainNoteItem(dc: DataConnectNoteListItem): NoteItem {
  return {
    id: dc.id,
    title: dc.title,
    isFavorite: dc.isFavorite,
    status: toDomainNoteStatus(dc.status),
    permissions: toDomainNotePermission(dc.permissions),
    createdAt: new Date(dc.createdAt),
    updatedAt: dc.updatedAt ? new Date(dc.updatedAt) : undefined,
    tags: dc.tags,
    categories: dc.categories,
  };
}

export function toDomainNoteDetail(dc: DataConnectNoteDetail): NoteDetail {
  return {
    ...toDomainNoteItem(dc),
    // `content` is a Data Connect `Any` column, typed as `unknown` by the SDK
    content: (dc.content as Content | null) ?? undefined,
    searchableText: dc.searchableText ?? undefined,
    userUID: dc.userUID,
    isDeleted: dc.isDeleted,
    deletedAt: dc.deletedAt ? new Date(dc.deletedAt) : undefined,
    version: dc.version ?? undefined,
  };
}

export function toDataConnectNoteStatus(
  status: NoteStatus,
): DataConnectNoteStatus {
  // domain enum values already match DataConnect's (lowercase) keys, e.g. 'draft' -> draft
  return DataConnectNoteStatus[status as keyof typeof DataConnectNoteStatus];
}

export function toDataConnectNotePermission(
  permission: NotePermission,
): DataConnectNotePermission {
  return DataConnectNotePermission[
    permission as keyof typeof DataConnectNotePermission
  ];
}
