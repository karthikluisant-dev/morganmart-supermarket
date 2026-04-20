using AutoMapper;
using Microsoft.EntityFrameworkCore;
using MorganSmartMart.Application.Common.Interfaces;
using MorganSmartMart.Application.Common.Models;
using MorganSmartMart.Application.DTOs.Categories;
using MorganSmartMart.Domain.Entities;

namespace MorganSmartMart.Application.Services;

public class CategoryService : ICategoryService
{
    private readonly IApplicationDbContext _db;
    private readonly IMapper _mapper;

    public CategoryService(IApplicationDbContext db, IMapper mapper)
    {
        _db = db;
        _mapper = mapper;
    }

    public async Task<PagedResult<CategoryDto>> GetAllAsync(string? search = null, int? page = null, int? pageSize = null)
    {
        var query = _db.Categories.Where(c => !c.IsDeleted).AsNoTracking();
        if (!string.IsNullOrWhiteSpace(search))
            query = query.Where(c => c.Name.Contains(search));

        var total = await query.CountAsync();
        var ordered = query.OrderBy(c => c.Name);

        List<Category> list;
        if (page.HasValue && pageSize.HasValue && pageSize.Value > 0)
            list = await ordered.Skip((page.Value - 1) * pageSize.Value).Take(pageSize.Value).ToListAsync();
        else
            list = await ordered.ToListAsync();

        return new PagedResult<CategoryDto>
        {
            Items = _mapper.Map<IEnumerable<CategoryDto>>(list),
            Total = total,
            Page = page ?? 1,
            PageSize = pageSize.HasValue && pageSize.Value > 0 ? pageSize.Value : total,
            TotalPages = pageSize.HasValue && pageSize.Value > 0 ? (int)Math.Ceiling(total / (double)pageSize.Value) : 1
        };
    }

    public async Task<CategoryDto?> GetByIdAsync(int id)
    {
        var c = await _db.Categories.FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);
        return c == null ? null : _mapper.Map<CategoryDto>(c);
    }

    public async Task<CategoryDto> CreateAsync(CreateCategoryDto dto)
    {
        var c = _mapper.Map<Category>(dto);
        _db.Categories.Add(c);
        await _db.SaveChangesAsync();
        return _mapper.Map<CategoryDto>(c);
    }

    public async Task<CategoryDto?> UpdateAsync(int id, UpdateCategoryDto dto)
    {
        var c = await _db.Categories.FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);
        if (c == null) return null;
        _mapper.Map(dto, c);
        c.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return _mapper.Map<CategoryDto>(c);
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var c = await _db.Categories.FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);
        if (c == null) return false;
        c.IsDeleted = true;
        c.IsActive = false;
        c.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return true;
    }
}
