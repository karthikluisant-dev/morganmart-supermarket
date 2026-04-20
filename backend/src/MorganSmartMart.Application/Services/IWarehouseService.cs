using MorganSmartMart.Application.Common.Models;
using MorganSmartMart.Application.DTOs.Inventory;

namespace MorganSmartMart.Application.Services;

public interface IWarehouseService
{
    Task<PagedResult<WarehouseDto>> GetAllAsync(string? search = null, int? page = null, int? pageSize = null);
    Task<WarehouseDto?> GetByIdAsync(int id);
    Task<WarehouseDto?> GetDefaultAsync();
    Task<WarehouseDto> CreateAsync(CreateWarehouseDto dto);
    Task<WarehouseDto?> UpdateAsync(int id, UpdateWarehouseDto dto);
    Task<bool> DeleteAsync(int id);
}
