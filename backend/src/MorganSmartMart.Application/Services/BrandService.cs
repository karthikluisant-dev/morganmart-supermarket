using AutoMapper;
using Microsoft.EntityFrameworkCore;
using MorganSmartMart.Application.Common.Interfaces;
using MorganSmartMart.Application.Common.Models;
using MorganSmartMart.Application.DTOs.Brands;
using MorganSmartMart.Domain.Entities;

namespace MorganSmartMart.Application.Services;

public class BrandService : IBrandService
{
    private readonly IApplicationDbContext _db;
    private readonly IMapper _mapper;

    public BrandService(IApplicationDbContext db, IMapper mapper)
    {
        _db = db;
        _mapper = mapper;
    }

    public async Task<PagedResult<BrandDto>> GetAllAsync(string? search = null, int? page = null, int? pageSize = null)
    {
        var query = _db.Brands.Where(b => !b.IsDeleted).AsNoTracking();
        if (!string.IsNullOrWhiteSpace(search))
            query = query.Where(b => b.Name.Contains(search));

        var total = await query.CountAsync();
        var ordered = query.OrderBy(b => b.Name);

        List<Brand> list;
        if (page.HasValue && pageSize.HasValue && pageSize.Value > 0)
            list = await ordered.Skip((page.Value - 1) * pageSize.Value).Take(pageSize.Value).ToListAsync();
        else
            list = await ordered.ToListAsync();

        return new PagedResult<BrandDto>
        {
            Items = _mapper.Map<IEnumerable<BrandDto>>(list),
            Total = total,
            Page = page ?? 1,
            PageSize = pageSize.HasValue && pageSize.Value > 0 ? pageSize.Value : total,
            TotalPages = pageSize.HasValue && pageSize.Value > 0 ? (int)Math.Ceiling(total / (double)pageSize.Value) : 1
        };
    }

    public async Task<BrandDto?> GetByIdAsync(int id)
    {
        var brand = await _db.Brands.FirstOrDefaultAsync(b => b.Id == id && !b.IsDeleted);
        return brand == null ? null : _mapper.Map<BrandDto>(brand);
    }

    public async Task<BrandDto> CreateAsync(CreateBrandDto dto)
    {
        var brand = _mapper.Map<Brand>(dto);
        _db.Brands.Add(brand);
        await _db.SaveChangesAsync();
        return _mapper.Map<BrandDto>(brand);
    }

    public async Task<BrandDto?> UpdateAsync(int id, UpdateBrandDto dto)
    {
        var brand = await _db.Brands.FirstOrDefaultAsync(b => b.Id == id && !b.IsDeleted);
        if (brand == null) return null;
        _mapper.Map(dto, brand);
        brand.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return _mapper.Map<BrandDto>(brand);
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var brand = await _db.Brands.FirstOrDefaultAsync(b => b.Id == id && !b.IsDeleted);
        if (brand == null) return false;
        brand.IsDeleted = true;
        brand.IsActive = false;
        brand.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return true;
    }
}
