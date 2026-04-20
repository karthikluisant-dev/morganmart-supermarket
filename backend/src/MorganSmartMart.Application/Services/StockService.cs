using AutoMapper;
using Microsoft.EntityFrameworkCore;
using MorganSmartMart.Application.Common.Interfaces;
using MorganSmartMart.Application.Common.Models;
using MorganSmartMart.Application.DTOs.Inventory;
using MorganSmartMart.Domain.Entities;
using MorganSmartMart.Domain.Enums;

namespace MorganSmartMart.Application.Services;

public class StockService : IStockService
{
    private readonly IApplicationDbContext _db;
    private readonly IMapper _mapper;

    public StockService(IApplicationDbContext db, IMapper mapper)
    {
        _db = db;
        _mapper = mapper;
    }

    public async Task<PagedResult<StockItemDto>> GetStockAsync(int? warehouseId = null, bool lowStockOnly = false, string? search = null, int? page = null, int? pageSize = null)
    {
        var query = _db.StockItems
            .Include(s => s.Product)
            .Include(s => s.Warehouse)
            .Where(s => !s.IsDeleted)
            .AsNoTracking();

        if (warehouseId.HasValue) query = query.Where(s => s.WarehouseId == warehouseId.Value);
        if (lowStockOnly) query = query.Where(s => s.Quantity <= s.ReorderLevel);
        if (!string.IsNullOrWhiteSpace(search))
            query = query.Where(s => s.Product != null && (s.Product.Name.Contains(search) || s.Product.SKU.Contains(search)));

        var total = await query.CountAsync();
        var ordered = query.OrderBy(s => s.Product!.Name);

        List<StockItem> list;
        if (page.HasValue && pageSize.HasValue && pageSize.Value > 0)
            list = await ordered.Skip((page.Value - 1) * pageSize.Value).Take(pageSize.Value).ToListAsync();
        else
            list = await ordered.ToListAsync();

        return new PagedResult<StockItemDto>
        {
            Items = _mapper.Map<IEnumerable<StockItemDto>>(list),
            Total = total,
            Page = page ?? 1,
            PageSize = pageSize.HasValue && pageSize.Value > 0 ? pageSize.Value : total,
            TotalPages = pageSize.HasValue && pageSize.Value > 0 ? (int)Math.Ceiling(total / (double)pageSize.Value) : 1
        };
    }

    public async Task<IEnumerable<StockItemDto>> GetStockByProductAsync(int productId)
    {
        var list = await _db.StockItems
            .Include(s => s.Product)
            .Include(s => s.Warehouse)
            .Where(s => s.ProductId == productId && !s.IsDeleted)
            .AsNoTracking()
            .ToListAsync();
        return _mapper.Map<IEnumerable<StockItemDto>>(list);
    }

    public async Task<StockItemDto?> UpdateStockLevelsAsync(UpdateStockLevelsDto dto)
    {
        var item = await _db.StockItems
            .FirstOrDefaultAsync(s => s.ProductId == dto.ProductId && s.WarehouseId == dto.WarehouseId && !s.IsDeleted);

        if (item == null)
        {
            item = new StockItem
            {
                ProductId = dto.ProductId,
                WarehouseId = dto.WarehouseId,
                Quantity = 0,
                ReorderLevel = dto.ReorderLevel,
                MaxLevel = dto.MaxLevel
            };
            _db.StockItems.Add(item);
        }
        else
        {
            item.ReorderLevel = dto.ReorderLevel;
            item.MaxLevel = dto.MaxLevel;
            item.UpdatedAt = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync();

        var saved = await _db.StockItems.Include(s => s.Product).Include(s => s.Warehouse)
            .FirstAsync(s => s.Id == item.Id);
        return _mapper.Map<StockItemDto>(saved);
    }

    public async Task<StockMovementDto> RecordMovementAsync(CreateStockMovementDto dto, string? userId)
    {
        // Outbound movements store negative quantities
        var signedQty = dto.MovementType switch
        {
            MovementType.Sale or MovementType.Damage => -Math.Abs(dto.Quantity),
            MovementType.Purchase or MovementType.Return => Math.Abs(dto.Quantity),
            MovementType.Adjustment or MovementType.Transfer => dto.Quantity, // caller decides sign
            _ => dto.Quantity
        };

        var movement = new StockMovement
        {
            ProductId = dto.ProductId,
            WarehouseId = dto.WarehouseId,
            MovementType = dto.MovementType,
            Quantity = signedQty,
            UnitCost = dto.UnitCost,
            ReferenceNo = dto.ReferenceNo,
            Notes = dto.Notes,
            MovementDate = DateTime.UtcNow,
            UserId = userId
        };
        _db.StockMovements.Add(movement);

        // Update / create stock item
        var stockItem = await _db.StockItems
            .FirstOrDefaultAsync(s => s.ProductId == dto.ProductId && s.WarehouseId == dto.WarehouseId && !s.IsDeleted);

        if (stockItem == null)
        {
            stockItem = new StockItem
            {
                ProductId = dto.ProductId,
                WarehouseId = dto.WarehouseId,
                Quantity = signedQty,
                ReorderLevel = 0,
                MaxLevel = 0
            };
            _db.StockItems.Add(stockItem);
        }
        else
        {
            stockItem.Quantity += signedQty;
            stockItem.UpdatedAt = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync();

        var saved = await _db.StockMovements.Include(m => m.Product).Include(m => m.Warehouse)
            .FirstAsync(m => m.Id == movement.Id);
        return _mapper.Map<StockMovementDto>(saved);
    }

    public async Task<PagedResult<StockMovementDto>> GetMovementsAsync(int? productId = null, int? warehouseId = null, DateTime? fromDate = null, DateTime? toDate = null, int? page = null, int? pageSize = null)
    {
        var query = _db.StockMovements
            .Include(m => m.Product)
            .Include(m => m.Warehouse)
            .Where(m => !m.IsDeleted)
            .AsNoTracking();

        if (productId.HasValue) query = query.Where(m => m.ProductId == productId.Value);
        if (warehouseId.HasValue) query = query.Where(m => m.WarehouseId == warehouseId.Value);
        if (fromDate.HasValue) query = query.Where(m => m.MovementDate >= fromDate.Value);
        if (toDate.HasValue) query = query.Where(m => m.MovementDate <= toDate.Value);

        var total = await query.CountAsync();
        var ordered = query.OrderByDescending(m => m.MovementDate);

        List<StockMovement> list;
        if (page.HasValue && pageSize.HasValue && pageSize.Value > 0)
            list = await ordered.Skip((page.Value - 1) * pageSize.Value).Take(pageSize.Value).ToListAsync();
        else
            list = await ordered.ToListAsync();

        return new PagedResult<StockMovementDto>
        {
            Items = _mapper.Map<IEnumerable<StockMovementDto>>(list),
            Total = total,
            Page = page ?? 1,
            PageSize = pageSize.HasValue && pageSize.Value > 0 ? pageSize.Value : total,
            TotalPages = pageSize.HasValue && pageSize.Value > 0 ? (int)Math.Ceiling(total / (double)pageSize.Value) : 1
        };
    }

    public async Task<IEnumerable<StockValuationDto>> GetValuationAsync()
    {
        var data = await _db.StockItems
            .Include(s => s.Product)
            .Include(s => s.Warehouse)
            .Where(s => !s.IsDeleted)
            .AsNoTracking()
            .ToListAsync();

        return data
            .GroupBy(s => new { s.WarehouseId, WarehouseName = s.Warehouse != null ? s.Warehouse.Name : "" })
            .Select(g => new StockValuationDto
            {
                WarehouseId = g.Key.WarehouseId,
                WarehouseName = g.Key.WarehouseName,
                TotalItems = g.Sum(x => x.Quantity),
                TotalValue = g.Sum(x => x.Quantity * (x.Product != null ? x.Product.CostPrice : 0))
            })
            .ToList();
    }
}
