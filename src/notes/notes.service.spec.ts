import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { NotesService } from './notes.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotePermission, NoteStatus } from './interfaces/note.interface';
import {
  ListQueryDto,
  OrderBy,
  OrderDirection,
} from '../common/dto/list-query.dto';
import { CreateNoteDto } from './dto/create-note.dto';

describe('NotesService', () => {
  let service: NotesService;
  let prismaMock: {
    note: {
      findMany: jest.Mock;
      count: jest.Mock;
      create: jest.Mock;
      findFirst: jest.Mock;
    };
    $transaction: jest.Mock;
  };

  beforeEach(async () => {
    prismaMock = {
      note: {
        findMany: jest.fn(),
        count: jest.fn(),
        create: jest.fn(),
        findFirst: jest.fn(),
      },
      $transaction: jest.fn((ops: Promise<unknown>[]) => Promise.all(ops)),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotesService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<NotesService>(NotesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findPage', () => {
    it('queries paginated non-deleted notes and returns mapped items + total', async () => {
      const createdAt = new Date('2026-01-01T00:00:00.000Z');
      const updatedAt = new Date('2026-01-02T00:00:00.000Z');

      prismaMock.note.findMany.mockResolvedValue([
        {
          id: 'note-1',
          title: 'First note',
          isFavorite: false,
          status: 'draft',
          permissions: 'private',
          version: 1,
          createdAt,
          updatedAt,
          noteTags: [{ tag: { name: 'ts' } }],
          noteCategories: [{ category: { name: 'work' } }],
        },
      ]);
      prismaMock.note.count.mockResolvedValue(1);

      const query: ListQueryDto = {
        page: 1,
        limit: 10,
        sortBy: OrderBy.UPDATED_AT,
        sortOrder: OrderDirection.DESC,
        includeDeleted: false,
      };

      const result = await service.findPage(query);

      expect(prismaMock.note.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { isDeleted: false },
          skip: 10,
          take: 10,
          orderBy: { updatedAt: 'desc' },
        }),
      );
      expect(prismaMock.note.count).toHaveBeenCalledWith({
        where: { isDeleted: false },
      });
      expect(result).toEqual({
        total: 1,
        data: [
          {
            id: 'note-1',
            title: 'First note',
            isFavorite: false,
            status: NoteStatus.DRAFT,
            permissions: NotePermission.PRIVATE,
            createdAt,
            updatedAt,
            tags: [{ name: 'ts' }],
            categories: [{ name: 'work' }],
          },
        ],
      });
    });

    it('defaults to sorting by createdAt ascending', async () => {
      prismaMock.note.findMany.mockResolvedValue([]);
      prismaMock.note.count.mockResolvedValue(0);

      const query = new ListQueryDto();
      await service.findPage(query);

      expect(prismaMock.note.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 0,
          take: 10,
          orderBy: { createdAt: 'asc' },
        }),
      );
    });
  });

  describe('noteInsert', () => {
    it('creates a note with extracted searchableText and unique tags/categories', async () => {
      prismaMock.note.create.mockResolvedValue({
        id: 'note-1',
        title: 'New Note',
      });

      const dto: CreateNoteDto = {
        title: 'New Note',
        content: { ops: [{ insert: 'Hello' }, { insert: 'World' }] },
        tags: ['ts', 'ts', 'nest'],
        categories: ['work'],
        isFavorite: true,
        status: NoteStatus.DRAFT,
        permissions: NotePermission.PRIVATE,
      };

      const message = await service.noteInsert(dto, 'user-1');

      expect(prismaMock.note.create).toHaveBeenCalledWith({
        data: {
          title: 'New Note',
          content: dto.content,
          searchableText: 'Hello World',
          userUID: 'user-1',
          isFavorite: true,
          status: 'draft',
          permissions: 'private',
          noteTags: {
            create: [
              {
                tag: {
                  connectOrCreate: {
                    where: { name: 'ts' },
                    create: { name: 'ts' },
                  },
                },
              },
              {
                tag: {
                  connectOrCreate: {
                    where: { name: 'nest' },
                    create: { name: 'nest' },
                  },
                },
              },
            ],
          },
          noteCategories: {
            create: [
              {
                category: {
                  connectOrCreate: {
                    where: { name: 'work' },
                    create: { name: 'work' },
                  },
                },
              },
            ],
          },
        },
        select: { id: true, title: true },
      });
      expect(message).toBe('Note "New Note" was created successfully');
    });
  });

  describe('findOne', () => {
    const id = '0f8fad5b-d9cb-469f-a165-70867728950e';
    const owner = 'user-1';
    const stranger = 'user-2';

    const prismaNote = (permissions: 'private' | 'shared' | 'public') => ({
      id,
      title: 'My note',
      content: { ops: [{ insert: 'Hello' }] },
      searchableText: 'Hello',
      isFavorite: true,
      status: 'published',
      permissions,
      version: 3,
      userUID: owner,
      isDeleted: false,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-02T00:00:00.000Z'),
      deletedAt: null,
      noteTags: [{ tag: { name: 'tag' } }],
      noteCategories: [],
    });

    const mockNote = (permissions: 'private' | 'shared' | 'public') =>
      prismaMock.note.findFirst.mockResolvedValue(prismaNote(permissions));

    it('returns the mapped note detail to its owner', async () => {
      mockNote('private');

      const note = await service.findOne(id, owner);

      expect(prismaMock.note.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id, isDeleted: false },
        }),
      );
      expect(note).toEqual({
        id,
        title: 'My note',
        content: { ops: [{ insert: 'Hello' }] },
        searchableText: 'Hello',
        isFavorite: true,
        status: NoteStatus.PUBLISHED,
        permissions: NotePermission.PRIVATE,
        version: 3,
        userUID: owner,
        isDeleted: false,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-02T00:00:00.000Z'),
        deletedAt: undefined,
        tags: [{ name: 'tag' }],
        categories: [],
      });
    });

    it('returns a public note to a non-owner', async () => {
      mockNote('public');

      const note = await service.findOne(id, stranger);

      expect(note.permissions).toBe(NotePermission.PUBLIC);
      expect(note.userUID).toBe(owner);
    });

    it.each(['private', 'shared'] as const)(
      'throws NotFoundException when a non-owner requests a %s note',
      async (permissions) => {
        mockNote(permissions);

        await expect(service.findOne(id, stranger)).rejects.toBeInstanceOf(
          NotFoundException,
        );
      },
    );

    it('throws NotFoundException when no note matches', async () => {
      prismaMock.note.findFirst.mockResolvedValue(null);

      await expect(service.findOne(id, owner)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('rethrows Prisma errors', async () => {
      prismaMock.note.findFirst.mockRejectedValue(new Error('boom'));

      await expect(service.findOne(id, owner)).rejects.toThrow('boom');
    });
  });
});
