import { Test, TestingModule } from '@nestjs/testing';
import { NotesController } from './notes.controller';
import { NotesService } from './notes.service';
import type { DecodedIdToken } from 'firebase-admin/auth';
import {
  NoteDetail,
  NotePermission,
  NoteStatus,
} from './interfaces/note.interface';

describe('NotesController', () => {
  let controller: NotesController;
  let service: jest.Mocked<Pick<NotesService, 'findOne'>>;

  beforeEach(async () => {
    service = { findOne: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [NotesController],
      providers: [{ provide: NotesService, useValue: service }],
    }).compile();

    controller = module.get<NotesController>(NotesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findOne', () => {
    it('wraps the note returned by the service in a SingleResponse', async () => {
      const id = '0f8fad5b-d9cb-469f-a165-70867728950e';
      const note: NoteDetail = {
        id,
        title: 'My note',
        isFavorite: false,
        status: NoteStatus.DRAFT,
        permissions: NotePermission.PRIVATE,
        userUID: 'user-1',
        isDeleted: false,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
      };
      service.findOne.mockResolvedValue(note);

      const response = await controller.findOne(id, {
        uid: 'user-1',
      } as DecodedIdToken);

      expect(service.findOne).toHaveBeenCalledWith(id, 'user-1');
      expect(response).toMatchObject({
        success: true,
        data: note,
        message: 'Note retrieved successfully',
      });
    });
  });
});
