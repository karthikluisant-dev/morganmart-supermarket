using MorganSmartMart.Application.Common.Models;
using MorganSmartMart.Application.DTOs.Categories;

namespace MorganSmartMart.Application.Services;

public interface ICategoryService
{
    Task<PagedResult<CategoryDto>> GetAllAsync(string? search = null, int? page = null, int? pageSize = null);
    Task<CategoryDto?> GetByIdAsync(int id);
    Task<CategoryDto> CreateAsync(CreateCategoryDto dto);
    Task<CategoryDto?> UpdateAsync(int id, UpdateCategoryDto dto);
    Task<bool> DeleteAsync(int id);
}
