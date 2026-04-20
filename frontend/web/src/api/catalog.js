import api from './client.js';

// ─────────────────────────────────────────────────────────────────────────────
// Catalog API + boundary mapping.
//
// All list endpoints now return a PagedResult<T> wrapper:
//   { items, total, page, pageSize, totalPages }
//
// Each list helper supports two call styles:
//
//   1. Dropdown style (existing callers — forms, pickers):
//        const list = await fetchBrands();          // → mapped array
//      The helper omits page/pageSize, the BE returns everything in one
//      page, and we unwrap `items` for the caller.
//
//   2. Paged style (list pages, via usePagedQuery):
//        const result = await fetchBrandsPaged({ search, page, pageSize });
//      Returns the full PagedResult wrapper with `items` mapped.
//
// The customer-facing fetchProducts/fetchProduct/fetchCategories helpers below
// keep returning mapped arrays exactly like before — no FE call site has to
// change for non-paginated use.
// ─────────────────────────────────────────────────────────────────────────────

const PLACEHOLDER_IMAGE =
  'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=70';

export function mapProduct(p) {
  const price = Number(p.sellingPrice ?? 0);
  const mrp = Number(p.mrp ?? 0);
  return {
    id: p.id,
    name: p.name,
    sku: p.sku,
    description: p.description ?? '',
    unit: p.unit,
    price,
    oldPrice: mrp > price ? mrp : undefined,
    image: p.imageUrl || PLACEHOLDER_IMAGE,
    brandId: p.brandId,
    brand: p.brandName ?? '',
    subcategoryId: p.subcategoryId,
    subcategoryName: p.subcategoryName ?? '',
    isActive: p.isActive
  };
}

// Internal: unwrap a PagedResult or pass-through a bare array.
function unwrapItems(res) {
  if (Array.isArray(res)) return res;
  return res?.items ?? [];
}

// ── Products ────────────────────────────────────────────────────────────────

export async function fetchProducts(params = {}) {
  const { data } = await api.get('/products', { params });
  const items = unwrapItems(data);
  return items.map(mapProduct);
}

export async function fetchProductsPaged({ search, brandId, subcategoryId, categoryId, maxPrice, sortBy, page, pageSize } = {}) {
  const { data } = await api.get('/products', {
    params: { search, brandId, subcategoryId, categoryId, maxPrice, sortBy, page, pageSize }
  });
  return {
    items: (data?.items ?? []).map(mapProduct),
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    pageSize: data?.pageSize ?? 0,
    totalPages: data?.totalPages ?? 1
  };
}

export async function fetchProduct(id) {
  const { data } = await api.get(`/products/${id}`);
  return mapProduct(data);
}

export async function createProduct(dto) {
  const { data } = await api.post('/products', dto);
  return mapProduct(data);
}

export async function updateProduct(id, dto) {
  const { data } = await api.put(`/products/${id}`, dto);
  return mapProduct(data);
}

export async function deleteProduct(id) {
  await api.delete(`/products/${id}`);
}

// ── Categories ──────────────────────────────────────────────────────────────

export async function fetchCategories() {
  const { data } = await api.get('/categories');
  const items = unwrapItems(data);
  return items.map(c => ({
    id: c.id,
    name: c.name,
    description: c.description ?? '',
    image: c.imageUrl || null
  }));
}

export async function fetchCategoriesRaw() {
  // Dropdown helper that returns RAW BE DTOs (with isActive, imageUrl, etc.)
  // — used by admin pages that need the unmapped shape.
  const { data } = await api.get('/categories');
  return unwrapItems(data);
}

export async function fetchCategoriesPaged({ search, page, pageSize } = {}) {
  const { data } = await api.get('/categories', { params: { search, page, pageSize } });
  return {
    items: data?.items ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    pageSize: data?.pageSize ?? 0,
    totalPages: data?.totalPages ?? 1
  };
}

export async function createCategory(dto) {
  const { data } = await api.post('/categories', dto);
  return data;
}
export async function updateCategory(id, dto) {
  const { data } = await api.put(`/categories/${id}`, dto);
  return data;
}
export async function deleteCategory(id) {
  await api.delete(`/categories/${id}`);
}

// ── Subcategories ───────────────────────────────────────────────────────────

export async function fetchSubcategories() {
  const { data } = await api.get('/subcategories');
  const items = unwrapItems(data);
  return items.map(s => ({
    id: s.id,
    name: s.name,
    categoryId: s.categoryId,
    categoryName: s.categoryName ?? ''
  }));
}

export async function fetchSubcategoriesRaw() {
  const { data } = await api.get('/subcategories');
  return unwrapItems(data);
}

export async function fetchSubcategoriesPaged({ categoryId, search, page, pageSize } = {}) {
  const { data } = await api.get('/subcategories', { params: { categoryId, search, page, pageSize } });
  return {
    items: data?.items ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    pageSize: data?.pageSize ?? 0,
    totalPages: data?.totalPages ?? 1
  };
}

export async function createSubcategory(dto) {
  const { data } = await api.post('/subcategories', dto);
  return data;
}
export async function updateSubcategory(id, dto) {
  const { data } = await api.put(`/subcategories/${id}`, dto);
  return data;
}
export async function deleteSubcategory(id) {
  await api.delete(`/subcategories/${id}`);
}

// ── Brands ──────────────────────────────────────────────────────────────────

export async function fetchBrands() {
  const { data } = await api.get('/brands');
  const items = unwrapItems(data);
  return items.map(b => ({
    id: b.id,
    name: b.name,
    logo: b.logoUrl || null
  }));
}

export async function fetchBrandsRaw() {
  const { data } = await api.get('/brands');
  return unwrapItems(data);
}

export async function fetchBrandsPaged({ search, page, pageSize } = {}) {
  const { data } = await api.get('/brands', { params: { search, page, pageSize } });
  return {
    items: data?.items ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    pageSize: data?.pageSize ?? 0,
    totalPages: data?.totalPages ?? 1
  };
}

export async function createBrand(dto) {
  const { data } = await api.post('/brands', dto);
  return data;
}
export async function updateBrand(id, dto) {
  const { data } = await api.put(`/brands/${id}`, dto);
  return data;
}
export async function deleteBrand(id) {
  await api.delete(`/brands/${id}`);
}

// ── Shop bundle (customer-side, parallel load for Shop.jsx) ────────────────

export async function fetchShopBundle() {
  const [products, categories, subcategories, brands] = await Promise.all([
    fetchProducts(),
    fetchCategories(),
    fetchSubcategories(),
    fetchBrands()
  ]);
  const subToCat = Object.fromEntries(subcategories.map(s => [s.id, s.categoryId]));
  return { products, categories, subcategories, brands, subToCat };
}
