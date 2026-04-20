using MorganSmartMart.Application.Common.Models;
using MorganSmartMart.Application.DTOs.Brands;

namespace MorganSmartMart.Application.Services;

public interface IBrandService
{
    Task<PagedResult<BrandDto>> GetAllAsync(string? search = null, int? page = null, int? pageSize = null);
    Task<BrandDto?> GetByIdAsync(int id);
    Task<BrandDto> CreateAsync(CreateBrandDto dto);
    Task<BrandDto?> UpdateAsync(int id, UpdateBrandDto dto);
    Task<bool> DeleteAsync(int id);
}
