using AutoMapper;
using Microsoft.EntityFrameworkCore;
using MorganSmartMart.Application.Common.Interfaces;
using MorganSmartMart.Application.Common.Models;
using MorganSmartMart.Application.DTOs.Subcategories;
using MorganSmartMart.Domain.Entities;

namespace MorganSmartMart.Application.Services;

public class SubcategoryService : ISubcategoryService
{
    private readonly IApplicationDbContext _db;
    private readonly IMapper _mapper;

    public SubcategoryService(IApplicationDbContext db, IMapper mapper)
    {
        _db = db;
        _mapper = mapper;
    }

    public async Task<PagedResult<SubcategoryDto>> GetAllAsync(int? categoryId = null, string? search = null, int? page = null, int? pageSize = null)
    {
        var query = _db.Subcategories.Include(s => s.Category).Where(s => !s.IsDeleted).AsNoTracking();
        if (categoryId.HasValue) query = query.Where(s => s.CategoryId == categoryId.Value);
        if (!string.IsNullOrWhiteSpace(search))
            query = query.Where(s => s.Name.Contains(search));

        var total = await query.CountAsync();
        var ordered = query.OrderBy(s => s.Name);

        List<Subcategory> list;
        if (page.HasValue && pageSize.HasValue && pageSize.Value > 0)
            list = await ordered.Skip((page.Value - 1) * pageSize.Value).Take(pageSize.Value).ToListAsync();
        else
            list = await ordered.ToListAsync();

        return new PagedResult<SubcategoryDto>
        {
            Items = _mapper.Map<IEnumerable<SubcategoryDto>>(list),
            Total = total,
            Page = page ?? 1,
            PageSize = pageSize.HasValue && pageSize.Value > 0 ? pageSize.Value : total,
            TotalPages = pageSize.HasValue && pageSize.Value > 0 ? (int)Math.Ceiling(total / (double)pageSize.Value) : 1
        };
    }

    public async Task<SubcategoryDto?> GetByIdAsync(int id)
    {
        var s = await _db.Subcategories.Include(x => x.Category).FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);
        return s == null ? null : _mapper.Map<SubcategoryDto>(s);
    }

    public async Task<SubcategoryDto> CreateAsync(CreateSubcategoryDto dto)
    {
        var s = _mapper.Map<Subcategory>(dto);
        _db.Subcategories.Add(s);
        await _db.SaveChangesAsync();
        return _mapper.Map<SubcategoryDto>(s);
    }

    public async Task<SubcategoryDto?> UpdateAsync(int id, UpdateSubcategoryDto dto)
    {
        var s = await _db.Subcategories.FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);
        if (s == null) return null;
        _mapper.Map(dto, s);
        s.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return _mapper.Map<SubcategoryDto>(s);
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var s = await _db.Subcategories.FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);
        if (s == null) return false;
        s.IsDeleted = true;
        s.IsActive = false;
        s.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return true;
    }
}
