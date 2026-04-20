using AutoMapper;
using Microsoft.EntityFrameworkCore;
using MorganSmartMart.Application.Common.Interfaces;
using MorganSmartMart.Application.Common.Models;
using MorganSmartMart.Application.DTOs.Delivery;
using MorganSmartMart.Domain.Entities;

namespace MorganSmartMart.Application.Services;

public class RiderService : IRiderService
{
    private readonly IApplicationDbContext _db;
    private readonly IMapper _mapper;

    public RiderService(IApplicationDbContext db, IMapper mapper)
    {
        _db = db;
        _mapper = mapper;
    }

    public async Task<PagedResult<RiderDto>> GetAllAsync(string? search = null, bool? availableOnly = null, int? page = null, int? pageSize = null)
    {
        var query = _db.Riders.Where(r => !r.IsDeleted).AsNoTracking();
        if (!string.IsNullOrWhiteSpace(search))
            query = query.Where(r => r.FullName.Contains(search) || r.Phone.Contains(search));
        if (availableOnly == true)
            query = query.Where(r => r.IsActive && r.IsAvailable);

        var total = await query.CountAsync();
        var ordered = query.OrderBy(r => r.FullName);

        List<Rider> list;
        if (page.HasValue && pageSize.HasValue && pageSize.Value > 0)
            list = await ordered.Skip((page.Value - 1) * pageSize.Value).Take(pageSize.Value).ToListAsync();
        else
            list = await ordered.ToListAsync();

        return new PagedResult<RiderDto>
        {
            Items = _mapper.Map<IEnumerable<RiderDto>>(list),
            Total = total,
            Page = page ?? 1,
            PageSize = pageSize.HasValue && pageSize.Value > 0 ? pageSize.Value : total,
            TotalPages = pageSize.HasValue && pageSize.Value > 0 ? (int)Math.Ceiling(total / (double)pageSize.Value) : 1
        };
    }

    public async Task<RiderDto?> GetByIdAsync(int id)
    {
        var r = await _db.Riders.FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);
        return r == null ? null : _mapper.Map<RiderDto>(r);
    }

    public async Task<RiderDto?> GetByUserIdAsync(string userId)
    {
        var r = await _db.Riders.FirstOrDefaultAsync(x => x.UserId == userId && !x.IsDeleted);
        return r == null ? null : _mapper.Map<RiderDto>(r);
    }

    public async Task<RiderDto> CreateAsync(CreateRiderDto dto, string? identityUserId)
    {
        var r = _mapper.Map<Rider>(dto);
        r.UserId = identityUserId;
        _db.Riders.Add(r);
        await _db.SaveChangesAsync();
        return _mapper.Map<RiderDto>(r);
    }

    public async Task<RiderDto?> UpdateAsync(int id, UpdateRiderDto dto)
    {
        var r = await _db.Riders.FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);
        if (r == null) return null;
        _mapper.Map(dto, r);
        r.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return _mapper.Map<RiderDto>(r);
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var r = await _db.Riders.FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);
        if (r == null) return false;
        r.IsDeleted = true;
        r.IsActive = false;
        r.IsAvailable = false;
        r.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<RiderDto?> SetAvailabilityAsync(int id, bool isAvailable)
    {
        var r = await _db.Riders.FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted && x.IsActive);
        if (r == null) return null;
        r.IsAvailable = isAvailable;
        r.LastSeenAt = DateTime.UtcNow;
        r.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return _mapper.Map<RiderDto>(r);
    }
}
