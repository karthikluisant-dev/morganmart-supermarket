using MorganSmartMart.Application.Common.Models;
using MorganSmartMart.Application.DTOs.Subcategories;

namespace MorganSmartMart.Application.Services;

public interface ISubcategoryService
{
    Task<PagedResult<SubcategoryDto>> GetAllAsync(int? categoryId = null, string? search = null, int? page = null, int? pageSize = null);
    Task<SubcategoryDto?> GetByIdAsync(int id);
    Task<SubcategoryDto> CreateAsync(CreateSubcategoryDto dto);
    Task<SubcategoryDto?> UpdateAsync(int id, UpdateSubcategoryDto dto);
    Task<bool> DeleteAsync(int id);
}
