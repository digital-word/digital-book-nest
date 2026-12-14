import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { NotesService } from './notes.service';
import { noteDetail } from '@dataconnect/admin-generated';
import { NotePermission, NoteStatus } from './interfaces/note.interface';

jest.mock('@dataconnect/admin-generated', () => ({
  ...jest.requireActual<typeof import('@dataconnect/admin-generated')>(
    '@dataconnect/admin-generated',
  ),
  noteDetail: jest.fn(),
}));

const mockedNoteDetail = jest.mocked(noteDetail);

describe('NotesService', () => {
  let service: NotesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [NotesService],
    }).compile();

    service = module.get<NotesService>(NotesService);
    mockedNoteDetail.mockReset();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findOne', () => {
    const id = '0f8fad5b-d9cb-469f-a165-70867728950e';
    const owner = 'user-1';
    const stranger = 'user-2';

    const dcNote = (permissions: 'private' | 'shared' | 'public') => ({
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
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
      deletedAt: null,
      tags: [{ name: 'tag' }],
      categories: [],
    });

    const mockNote = (permissions: 'private' | 'shared' | 'public') =>
      mockedNoteDetail.mockResolvedValue({
        data: { notes: [dcNote(permissions)] },
      } as unknown as Awaited<ReturnType<typeof noteDetail>>);

    it('returns the mapped note detail to its owner', async () => {
      mockNote('private');

      const note = await service.findOne(id, owner);

      expect(mockedNoteDetail).toHaveBeenCalledWith({ id });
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
      mockedNoteDetail.mockResolvedValue({ data: { notes: [] } });

      await expect(service.findOne(id, owner)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('rethrows Data Connect errors', async () => {
      mockedNoteDetail.mockRejectedValue(new Error('boom'));

      await expect(service.findOne(id, owner)).rejects.toThrow('boom');
    });
  });
});
