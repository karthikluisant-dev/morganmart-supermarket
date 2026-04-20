using AutoMapper;
using Microsoft.EntityFrameworkCore;
using MorganSmartMart.Application.Common.Interfaces;
using MorganSmartMart.Application.Common.Models;
using MorganSmartMart.Application.DTOs.Inventory;
using MorganSmartMart.Domain.Entities;

namespace MorganSmartMart.Application.Services;

public class WarehouseService : IWarehouseService
{
    private readonly IApplicationDbContext _db;
    private readonly IMapper _mapper;

    public WarehouseService(IApplicationDbContext db, IMapper mapper)
    {
        _db = db;
        _mapper = mapper;
    }

    public async Task<PagedResult<WarehouseDto>> GetAllAsync(string? search = null, int? page = null, int? pageSize = null)
    {
        var query = _db.Warehouses.Where(w => !w.IsDeleted).AsNoTracking();
        if (!string.IsNullOrWhiteSpace(search))
            query = query.Where(w => w.Name.Contains(search));

        var total = await query.CountAsync();
        var ordered = query.OrderBy(w => w.Name);

        List<Warehouse> list;
        if (page.HasValue && pageSize.HasValue && pageSize.Value > 0)
            list = await ordered.Skip((page.Value - 1) * pageSize.Value).Take(pageSize.Value).ToListAsync();
        else
            list = await ordered.ToListAsync();

        return new PagedResult<WarehouseDto>
        {
            Items = _mapper.Map<IEnumerable<WarehouseDto>>(list),
            Total = total,
            Page = page ?? 1,
            PageSize = pageSize.HasValue && pageSize.Value > 0 ? pageSize.Value : total,
            TotalPages = pageSize.HasValue && pageSize.Value > 0 ? (int)Math.Ceiling(total / (double)pageSize.Value) : 1
        };
    }

    public async Task<WarehouseDto?> GetByIdAsync(int id)
    {
        var w = await _db.Warehouses.FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);
        return w == null ? null : _mapper.Map<WarehouseDto>(w);
    }

    public async Task<WarehouseDto?> GetDefaultAsync()
    {
        var w = await _db.Warehouses
            .Where(x => !x.IsDeleted && x.IsActive)
            .OrderBy(x => x.Id)
            .FirstOrDefaultAsync();
        return w == null ? null : _mapper.Map<WarehouseDto>(w);
    }

    public async Task<WarehouseDto> CreateAsync(CreateWarehouseDto dto)
    {
        var w = _mapper.Map<Warehouse>(dto);
        _db.Warehouses.Add(w);
        await _db.SaveChangesAsync();
        return _mapper.Map<WarehouseDto>(w);
    }

    public async Task<WarehouseDto?> UpdateAsync(int id, UpdateWarehouseDto dto)
    {
        var w = await _db.Warehouses.FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);
        if (w == null) return null;
        _mapper.Map(dto, w);
        w.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return _mapper.Map<WarehouseDto>(w);
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var w = await _db.Warehouses.FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);
        if (w == null) return false;
        w.IsDeleted = true;
        w.IsActive = false;
        w.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return true;
    }
}
