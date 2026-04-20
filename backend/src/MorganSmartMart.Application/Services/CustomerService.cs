using AutoMapper;
using Microsoft.EntityFrameworkCore;
using MorganSmartMart.Application.Common.Interfaces;
using MorganSmartMart.Application.Common.Models;
using MorganSmartMart.Application.DTOs.Customers;
using MorganSmartMart.Domain.Entities;
using MorganSmartMart.Domain.Enums;

namespace MorganSmartMart.Application.Services;

public class CustomerService : ICustomerService
{
    private readonly IApplicationDbContext _db;
    private readonly IMapper _mapper;

    public CustomerService(IApplicationDbContext db, IMapper mapper)
    {
        _db = db;
        _mapper = mapper;
    }

    public async Task<PagedResult<CustomerDto>> GetAllAsync(string? search = null, int? page = null, int? pageSize = null)
    {
        var query = _db.Customers.Where(c => !c.IsDeleted).AsNoTracking();
        if (!string.IsNullOrWhiteSpace(search))
            query = query.Where(c => c.FullName.Contains(search) || c.Phone.Contains(search) || c.Code.Contains(search));

        var total = await query.CountAsync();
        var ordered = query.OrderByDescending(c => c.CreatedAt);

        List<Customer> list;
        if (page.HasValue && pageSize.HasValue && pageSize.Value > 0)
            list = await ordered.Skip((page.Value - 1) * pageSize.Value).Take(pageSize.Value).ToListAsync();
        else
            list = await ordered.ToListAsync();

        return new PagedResult<CustomerDto>
        {
            Items = _mapper.Map<IEnumerable<CustomerDto>>(list),
            Total = total,
            Page = page ?? 1,
            PageSize = pageSize.HasValue && pageSize.Value > 0 ? pageSize.Value : total,
            TotalPages = pageSize.HasValue && pageSize.Value > 0 ? (int)Math.Ceiling(total / (double)pageSize.Value) : 1
        };
    }

    public async Task<CustomerDto?> GetByIdAsync(int id)
    {
        var c = await _db.Customers.FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);
        return c == null ? null : _mapper.Map<CustomerDto>(c);
    }

    public async Task<CustomerDto?> GetByPhoneAsync(string phone)
    {
        var c = await _db.Customers.FirstOrDefaultAsync(x => x.Phone == phone && !x.IsDeleted);
        return c == null ? null : _mapper.Map<CustomerDto>(c);
    }

    public async Task<CustomerDto?> GetByEmailAsync(string email)
    {
        if (string.IsNullOrWhiteSpace(email)) return null;
        var c = await _db.Customers
            .Where(x => !x.IsDeleted && x.Email != null && x.Email == email)
            .OrderByDescending(x => x.CreatedAt)
            .FirstOrDefaultAsync();
        return c == null ? null : _mapper.Map<CustomerDto>(c);
    }

    public async Task<CustomerDto> CreateAsync(CreateCustomerDto dto)
    {
        var c = _mapper.Map<Customer>(dto);
        c.Code = $"CUST{DateTime.UtcNow:yyMMddHHmmss}";
        c.JoinedDate = DateTime.UtcNow;
        c.LoyaltyTier = LoyaltyTier.Bronze;
        _db.Customers.Add(c);
        await _db.SaveChangesAsync();
        return _mapper.Map<CustomerDto>(c);
    }

    public async Task<CustomerDto?> UpdateAsync(int id, UpdateCustomerDto dto)
    {
        var c = await _db.Customers.FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);
        if (c == null) return null;
        _mapper.Map(dto, c);
        c.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return _mapper.Map<CustomerDto>(c);
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var c = await _db.Customers.FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);
        if (c == null) return false;
        c.IsDeleted = true;
        c.IsActive = false;
        c.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<LoyaltyBalanceDto?> GetLoyaltyAsync(int customerId)
    {
        var c = await _db.Customers.FirstOrDefaultAsync(x => x.Id == customerId && !x.IsDeleted);
        if (c == null) return null;

        var history = await _db.LoyaltyTransactions
            .Where(t => t.CustomerId == customerId && !t.IsDeleted)
            .OrderByDescending(t => t.TransactionDate)
            .AsNoTracking()
            .ToListAsync();

        return new LoyaltyBalanceDto
        {
            CustomerId = c.Id,
            FullName = c.FullName,
            Tier = c.LoyaltyTier,
            Points = c.LoyaltyPoints,
            TotalSpent = c.TotalSpent,
            History = _mapper.Map<IEnumerable<LoyaltyTransactionDto>>(history)
        };
    }

    public async Task<LoyaltyTransactionDto?> EarnPointsAsync(int customerId, LoyaltyActionDto dto)
    {
        var c = await _db.Customers.FirstOrDefaultAsync(x => x.Id == customerId && !x.IsDeleted);
        if (c == null) return null;

        var points = Math.Abs(dto.Points);
        c.LoyaltyPoints += points;
        UpdateTier(c);

        var txn = new LoyaltyTransaction
        {
            CustomerId = customerId,
            TransactionType = LoyaltyTransactionType.Earned,
            Points = points,
            ReferenceNo = dto.ReferenceNo,
            Notes = dto.Notes
        };
        _db.LoyaltyTransactions.Add(txn);
        await _db.SaveChangesAsync();
        return _mapper.Map<LoyaltyTransactionDto>(txn);
    }

    public async Task<LoyaltyTransactionDto?> RedeemPointsAsync(int customerId, LoyaltyActionDto dto)
    {
        var c = await _db.Customers.FirstOrDefaultAsync(x => x.Id == customerId && !x.IsDeleted);
        if (c == null) return null;

        var points = Math.Abs(dto.Points);
        if (c.LoyaltyPoints < points)
            throw new InvalidOperationException("Insufficient loyalty points.");

        c.LoyaltyPoints -= points;

        var txn = new LoyaltyTransaction
        {
            CustomerId = customerId,
            TransactionType = LoyaltyTransactionType.Redeemed,
            Points = -points,
            ReferenceNo = dto.ReferenceNo,
            Notes = dto.Notes
        };
        _db.LoyaltyTransactions.Add(txn);
        await _db.SaveChangesAsync();
        return _mapper.Map<LoyaltyTransactionDto>(txn);
    }

    private static void UpdateTier(Customer c)
    {
        c.LoyaltyTier = c.TotalSpent switch
        {
            >= 100000 => LoyaltyTier.Platinum,
            >= 50000 => LoyaltyTier.Gold,
            >= 10000 => LoyaltyTier.Silver,
            _ => LoyaltyTier.Bronze
        };
    }
}
