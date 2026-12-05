export * from './enums';
export * from './state-machines';
export * from './schemas';
export * from './pricing';

export const MARITIME_DISCLAIMER =
  'Platform notice: Accounts, profiles, and verification records reflect submitted documentation only and do not constitute statutory competency certification, STCW licensing, classification approval, or safety-critical engineering sign-off.';

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

