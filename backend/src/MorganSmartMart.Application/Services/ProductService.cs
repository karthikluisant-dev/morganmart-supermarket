using AutoMapper;
using Microsoft.EntityFrameworkCore;
using MorganSmartMart.Application.Common.Interfaces;
using MorganSmartMart.Application.Common.Models;
using MorganSmartMart.Application.DTOs.Products;
using MorganSmartMart.Domain.Entities;

namespace MorganSmartMart.Application.Services;

public class ProductService : IProductService
{
    private readonly IApplicationDbContext _db;
    private readonly IMapper _mapper;

    public ProductService(IApplicationDbContext db, IMapper mapper)
    {
        _db = db;
        _mapper = mapper;
    }

    public async Task<PagedResult<ProductDto>> GetAllAsync(
        string? search = null,
        int? brandId = null,
        int? subcategoryId = null,
        int? categoryId = null,
        decimal? maxPrice = null,
        string? sortBy = null,
        int? page = null,
        int? pageSize = null)
    {
        var query = _db.Products.Include(p => p.Brand).Include(p => p.Subcategory).Where(p => !p.IsDeleted).AsNoTracking();

        if (!string.IsNullOrWhiteSpace(search))
            query = query.Where(p => p.Name.Contains(search) || p.SKU.Contains(search) || (p.Barcode != null && p.Barcode.Contains(search)));
        if (brandId.HasValue) query = query.Where(p => p.BrandId == brandId.Value);
        if (subcategoryId.HasValue) query = query.Where(p => p.SubcategoryId == subcategoryId.Value);
        // Category filter walks the Subcategory → Category relationship so the
        // customer-facing Shop sidebar can filter by top-level category without
        // expanding it to a list of subcategory IDs first.
        if (categoryId.HasValue)
            query = query.Where(p => p.Subcategory != null && p.Subcategory.CategoryId == categoryId.Value);
        if (maxPrice.HasValue)
            query = query.Where(p => p.SellingPrice <= maxPrice.Value);

        var total = await query.CountAsync();

        // sortBy is a small enum-as-string. Anything unrecognised falls back to
        // newest first (the existing default), which doubles as the "Popular"
        // option on the customer side until we have real popularity data.
        IOrderedQueryable<Product> ordered = sortBy switch
        {
            "low" => query.OrderBy(p => p.SellingPrice),
            "high" => query.OrderByDescending(p => p.SellingPrice),
            "name" => query.OrderBy(p => p.Name),
            _ => query.OrderByDescending(p => p.CreatedAt)
        };

        List<Product> list;
        if (page.HasValue && pageSize.HasValue && pageSize.Value > 0)
            list = await ordered.Skip((page.Value - 1) * pageSize.Value).Take(pageSize.Value).ToListAsync();
        else
            list = await ordered.ToListAsync();

        return new PagedResult<ProductDto>
        {
            Items = _mapper.Map<IEnumerable<ProductDto>>(list),
            Total = total,
            Page = page ?? 1,
            PageSize = pageSize.HasValue && pageSize.Value > 0 ? pageSize.Value : total,
            TotalPages = pageSize.HasValue && pageSize.Value > 0 ? (int)Math.Ceiling(total / (double)pageSize.Value) : 1
        };
    }

    public async Task<ProductDto?> GetByIdAsync(int id)
    {
        var p = await _db.Products.Include(x => x.Brand).Include(x => x.Subcategory)
            .FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);
        return p == null ? null : _mapper.Map<ProductDto>(p);
    }

    public async Task<ProductDto> CreateAsync(CreateProductDto dto)
    {
        var p = _mapper.Map<Product>(dto);
        _db.Products.Add(p);
        await _db.SaveChangesAsync();
        return _mapper.Map<ProductDto>(p);
    }

    public async Task<ProductDto?> UpdateAsync(int id, UpdateProductDto dto)
    {
        var p = await _db.Products.FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);
        if (p == null) return null;
        _mapper.Map(dto, p);
        p.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return _mapper.Map<ProductDto>(p);
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var p = await _db.Products.FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);
        if (p == null) return false;
        p.IsDeleted = true;
        p.IsActive = false;
        p.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return true;
    }
}
