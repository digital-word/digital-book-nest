import { Transform } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsOptional,
  IsInt,
  Min,
  Max,
  IsEnum,
  IsBoolean,
} from 'class-validator';

export enum OrderDirection {
  ASC = 'ASC',
  DESC = 'DESC',
}

export enum OrderBy {
  TITLE = 'title',
  UPDATED_AT = 'updatedAt',
  CREATED_AT = 'createdAt',
}

/**
 * Common query parameters for list endpoints
 * Includes pagination, sorting, and filtering
 */
export class ListQueryDto {
  // Pagination
  @ApiPropertyOptional({ description: 'Page number', example: 0, default: 0 })
  @IsOptional()
  @Transform(({ value }: { value: string }) =>
    value ? Number.parseInt(value, 10) : 0,
  )
  @IsInt()
  @Min(0)
  page: number = 0;

  @ApiPropertyOptional({
    description: 'Items per page',
    example: 10,
    default: 10,
    minimum: 1,
    maximum: 100,
  })
  @IsOptional()
  @Transform(({ value }: { value: string }) =>
    value ? Number.parseInt(value, 10) : 10,
  )
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 10;

  // Sorting
  @ApiPropertyOptional({
    description: 'Field to sort by',
    enum: OrderBy,
    default: OrderBy.CREATED_AT,
    enumName: 'OrderBy',
    example: 'updatedAt',
  })
  @IsOptional()
  @IsEnum(OrderBy)
  sortBy?: OrderBy;

  @ApiPropertyOptional({
    description: 'Sort order',
    enum: OrderDirection,
    default: OrderDirection.ASC,
    enumName: 'SortOrder',
    example: OrderDirection.ASC,
  })
  @IsOptional()
  @IsEnum(OrderDirection)
  sortOrder?: OrderDirection;

  // Filtering
  @ApiPropertyOptional({
    description: 'Include soft-deleted items',
    example: false,
    default: false,
  })
  @IsOptional()
  @Transform(({ value }: { value: string }) => value === 'true')
  @IsBoolean()
  includeDeleted: boolean = false;
}
