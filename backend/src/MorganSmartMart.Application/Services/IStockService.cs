using MorganSmartMart.Application.Common.Models;
using MorganSmartMart.Application.DTOs.Inventory;

namespace MorganSmartMart.Application.Services;

public interface IStockService
{
    Task<PagedResult<StockItemDto>> GetStockAsync(int? warehouseId = null, bool lowStockOnly = false, string? search = null, int? page = null, int? pageSize = null);
    Task<IEnumerable<StockItemDto>> GetStockByProductAsync(int productId);
    Task<StockItemDto?> UpdateStockLevelsAsync(UpdateStockLevelsDto dto);
    Task<StockMovementDto> RecordMovementAsync(CreateStockMovementDto dto, string? userId);
    Task<PagedResult<StockMovementDto>> GetMovementsAsync(int? productId = null, int? warehouseId = null, DateTime? fromDate = null, DateTime? toDate = null, int? page = null, int? pageSize = null);
    Task<IEnumerable<StockValuationDto>> GetValuationAsync();
}
