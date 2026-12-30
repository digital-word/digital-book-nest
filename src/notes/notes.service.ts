import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  NoteDetail,
  NoteItem,
  NotePermission,
  Content,
} from './interfaces/note.interface';
import {
  ListQueryDto,
  OrderBy,
  OrderDirection,
} from '../common/dto/list-query.dto';
import { CreateNoteDto } from './dto/create-note.dto';
import { PrismaService } from '../prisma/prisma.service';
import {
  NOTE_DETAIL_INCLUDE,
  NOTE_LIST_SELECT,
  PrismaNoteDetail,
  toPrismaNoteStatus,
  toPrismaNotePermission,
  toDomainNoteItem,
  toDomainNoteDetail,
} from './notes.mapper';

const NOTE_SORT_ORDER: Record<
  OrderBy,
  (order: Prisma.SortOrder) => Prisma.NoteOrderByWithRelationInput
> = {
  [OrderBy.UPDATED_AT]: (order) => ({ updatedAt: order }),
  [OrderBy.CREATED_AT]: (order) => ({ createdAt: order }),
  [OrderBy.TITLE]: (order) => ({ title: order }),
};
const DEFAULT_SORT_KEY = OrderBy.CREATED_AT;

@Injectable()
export class NotesService {
  private readonly logger = new Logger(NotesService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Extract plain text from content for search optimization
   */
  private extractSearchableText(content: Content): string {
    if (!content?.ops) {
      return '';
    }

    return content.ops
      .map((op) => {
        if (typeof op.insert === 'string') {
          return op.insert;
        }
        return '';
      })
      .join(' ')
      .trim();
  }

  /**
   * Get a single page of notes using server-side pagination.
   *
   * @param query Pagination, sorting, and filtering options
   */
  async findPage(
    query: ListQueryDto,
  ): Promise<{ data: NoteItem[]; total: number }> {
    this.logger.debug(`findPage called: ${JSON.stringify(query)}`);
    const offset = query.page * query.limit;
    const sortKey = query.sortBy ?? DEFAULT_SORT_KEY;
    const order: Prisma.SortOrder =
      query.sortOrder === OrderDirection.DESC ? 'desc' : 'asc';
    const where: Prisma.NoteWhereInput = { isDeleted: false };

    try {
      const [rows, total] = await this.prisma.$transaction([
        this.prisma.note.findMany({
          where,
          skip: offset,
          take: query.limit,
          orderBy: NOTE_SORT_ORDER[sortKey](order),
          select: NOTE_LIST_SELECT,
        }),
        this.prisma.note.count({ where }),
      ]);
      const data = rows.map((note) => toDomainNoteItem(note));

      this.logger.log(`findPage result: total=${total}`);
      return { data, total };
    } catch (error) {
      this.logger.error('findPage failed', error);
      throw error;
    }
  }

  /**
   * Create a new note.
   *
   * @param dto     Validated note payload from the request body
   * @param userUID Authenticated user's UID (owner of the note)
   */
  async noteInsert(dto: CreateNoteDto, userUID: string): Promise<string> {
    this.logger.debug(`noteInsert called: ${JSON.stringify(dto)}`);
    const uniqueTags = dto.tags ? [...new Set(dto.tags)] : [];
    const uniqueCategories = dto.categories ? [...new Set(dto.categories)] : [];

    try {
      const created = await this.prisma.note.create({
        data: {
          title: dto.title,
          content: dto.content as unknown as Prisma.InputJsonValue | undefined,
          searchableText: dto.content
            ? this.extractSearchableText(dto.content)
            : undefined,
          userUID,
          isFavorite: dto.isFavorite,
          status: toPrismaNoteStatus(dto.status),
          permissions: toPrismaNotePermission(dto.permissions),
          ...(uniqueTags.length > 0 && {
            noteTags: {
              create: uniqueTags.map((name) => ({
                tag: {
                  connectOrCreate: {
                    where: { name },
                    create: { name },
                  },
                },
              })),
            },
          }),
          ...(uniqueCategories.length > 0 && {
            noteCategories: {
              create: uniqueCategories.map((name) => ({
                category: {
                  connectOrCreate: {
                    where: { name },
                    create: { name },
                  },
                },
              })),
            },
          }),
        },
        select: { id: true, title: true },
      });

      this.logger.log(`noteInsert result: id=${created.id}`);
      return `Note "${created.title}" was created successfully`;
    } catch (error) {
      this.logger.error('noteInsert failed', error);
      throw error;
    }
  }

  /**
   * Get a single (non-deleted) note by ID, including its full content.
   *
   * Only notes visible to the caller are returned (see `isVisibleTo`). A note
   * that exists but isn't visible is reported as 404 rather than 403 so its
   * existence isn't leaked.
   *
   * @param id      Note UUID
   * @param userUID Authenticated user's UID (the viewer)
   * @throws NotFoundException if no active note matches, or it isn't visible
   */
  async findOne(id: string, userUID: string): Promise<NoteDetail> {
    this.logger.debug(`findOne called: id=${id} user=${userUID}`);
    let note: PrismaNoteDetail | null;
    try {
      note = await this.prisma.note.findFirst({
        where: { id, isDeleted: false },
        include: NOTE_DETAIL_INCLUDE,
      });
    } catch (error) {
      this.logger.error('findOne failed', error);
      throw error;
    }

    if (!note) {
      this.logger.warn(`findOne: note id=${id} not found`);
      throw new NotFoundException(`Note with id "${id}" not found`);
    }

    const detail = toDomainNoteDetail(note);
    if (!this.isVisibleTo(detail, userUID)) {
      this.logger.warn(`findOne: note id=${id} not visible to user=${userUID}`);
      throw new NotFoundException(`Note with id "${id}" not found`);
    }

    this.logger.log(`findOne result: id=${detail.id}`);
    return detail;
  }

  /**
   * Visibility rule for reading a note: the owner can always see it, anyone
   * can see a `public` note. `shared` notes will additionally require a
   * per-user share check once sharing is implemented.
   */
  private isVisibleTo(note: NoteDetail, userUID: string): boolean {
    if (note.userUID === userUID) {
      return true;
    }
    if (note.permissions === NotePermission.PUBLIC) {
      return true;
    }
    // TODO(sharing): NotePermission.SHARED -> check if `userUID` is a share recipient
    return false;
  }

  /**
   * Generate a unique default title
   */
  private async generateDefaultTitle() {
    // TODO
  }

  /**
   * Update an existing note
   */
  async update() {
    // TODO
  }

  /**
   * Soft delete a note
   */
  async remove() {
    // TODO
  }

  /**
   * Permanently delete a note
   */
  async permanentlyDelete() {
    // TODO
  }

  /**
   * Restore a soft-deleted note
   */
  async restore() {
    // TODO
  }

  /**
   * Get favorite notes (paginated)
   */
  async findFavorites() {
    // TODO
  }

  /**
   * Search notes by text (paginated)
   */
  async search() {
    // TODO
  }
}
