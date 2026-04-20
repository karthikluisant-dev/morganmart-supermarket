using MorganSmartMart.Application.Common.Models;
using MorganSmartMart.Application.DTOs.Products;

namespace MorganSmartMart.Application.Services;

public interface IProductService
{
    Task<PagedResult<ProductDto>> GetAllAsync(
        string? search = null,
        int? brandId = null,
        int? subcategoryId = null,
        int? categoryId = null,
        decimal? maxPrice = null,
        string? sortBy = null,
        int? page = null,
        int? pageSize = null);
    Task<ProductDto?> GetByIdAsync(int id);
    Task<ProductDto> CreateAsync(CreateProductDto dto);
    Task<ProductDto?> UpdateAsync(int id, UpdateProductDto dto);
    Task<bool> DeleteAsync(int id);
}
