export interface PaginaMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Paginado<T> {
  data: T[];
  meta: PaginaMeta;
}
