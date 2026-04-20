import { apiFetch } from './api';

export type Product = {
  id: number;
  sku: string;
  name: string;
  description?: string | null;
  imageUrl?: string | null;
  unit: string;
  mrp: number;
  sellingPrice: number;
  costPrice: number;
  taxPercent: number;
  brandId: number;
  brandName?: string | null;
  subcategoryId: number;
  subcategoryName?: string | null;
  isActive: boolean;
};

export type PagedResult<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export async function listProducts(params?: {
  search?: string;
  page?: number;
  pageSize?: number;
}): Promise<Product[]> {
  const qs = new URLSearchParams();
  if (params?.search) qs.set('search', params.search);
  if (params?.page) qs.set('page', String(params.page));
  if (params?.pageSize) qs.set('pageSize', String(params.pageSize));
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  const result = await apiFetch<PagedResult<Product>>(`/products${suffix}`, { auth: false });
  return result.items ?? [];
}

export function getProduct(id: number) {
  return apiFetch<Product>(`/products/${id}`, { auth: false });
}
