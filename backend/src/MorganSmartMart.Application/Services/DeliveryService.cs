using AutoMapper;
using Microsoft.EntityFrameworkCore;
using MorganSmartMart.Application.Common.Interfaces;
using MorganSmartMart.Application.Common.Models;
using MorganSmartMart.Application.DTOs.Delivery;
using MorganSmartMart.Domain.Entities;
using MorganSmartMart.Domain.Enums;

namespace MorganSmartMart.Application.Services;

public class DeliveryService : IDeliveryService
{
    // Customer-facing ETA: once the rider starts the trip, we show a 20-minute
    // countdown on the Track Order page. Keep as a constant so the UI can
    // derive it (EstimatedDeliveryAt = OutForDeliveryAt + this).
    public static readonly TimeSpan DeliveryEta = TimeSpan.FromMinutes(20);

    private readonly IApplicationDbContext _db;
    private readonly IMapper _mapper;

    public DeliveryService(IApplicationDbContext db, IMapper mapper)
    {
        _db = db;
        _mapper = mapper;
    }

    // ── Reads ──────────────────────────────────────────────────────────────

    public async Task<PagedResult<DeliveryDto>> GetAllAsync(DeliveryStatus? status = null, int? riderId = null, string? search = null, int? page = null, int? pageSize = null)
    {
        var query = BaseQuery();

        if (status.HasValue) query = query.Where(d => d.Status == status.Value);
        if (riderId.HasValue) query = query.Where(d => d.RiderId == riderId.Value);
        if (!string.IsNullOrWhiteSpace(search))
            query = query.Where(d =>
                d.RecipientName.Contains(search) ||
                d.Phone.Contains(search) ||
                (d.Order != null && d.Order.OrderNumber.Contains(search)));

        var total = await query.CountAsync();
        var ordered = query.OrderByDescending(d => d.CreatedAt);

        List<Delivery> list;
        if (page.HasValue && pageSize.HasValue && pageSize.Value > 0)
            list = await ordered.Skip((page.Value - 1) * pageSize.Value).Take(pageSize.Value).ToListAsync();
        else
            list = await ordered.ToListAsync();

        return new PagedResult<DeliveryDto>
        {
            Items = _mapper.Map<IEnumerable<DeliveryDto>>(list),
            Total = total,
            Page = page ?? 1,
            PageSize = pageSize.HasValue && pageSize.Value > 0 ? pageSize.Value : total,
            TotalPages = pageSize.HasValue && pageSize.Value > 0 ? (int)Math.Ceiling(total / (double)pageSize.Value) : 1
        };
    }

    public async Task<DeliveryDto?> GetByIdAsync(int id)
    {
        var d = await BaseQuery().FirstOrDefaultAsync(x => x.Id == id);
        return d == null ? null : _mapper.Map<DeliveryDto>(d);
    }

    public async Task<DeliveryDto?> GetByOrderIdAsync(int orderId)
    {
        var d = await BaseQuery().FirstOrDefaultAsync(x => x.OrderId == orderId);
        return d == null ? null : _mapper.Map<DeliveryDto>(d);
    }

    public async Task<IEnumerable<DeliveryDto>> GetForRiderAsync(int riderId, bool activeOnly = true)
    {
        var query = BaseQuery().Where(d => d.RiderId == riderId);
        if (activeOnly)
            query = query.Where(d =>
                d.Status != DeliveryStatus.Completed &&
                d.Status != DeliveryStatus.Cancelled);

        var list = await query.OrderByDescending(d => d.CreatedAt).ToListAsync();
        return _mapper.Map<IEnumerable<DeliveryDto>>(list);
    }

    public async Task<IEnumerable<DeliveryDto>> GetForCustomerAsync(int customerId, bool activeOnly = false)
    {
        var query = BaseQuery().Where(d => d.Order != null && d.Order.CustomerId == customerId);
        if (activeOnly)
            query = query.Where(d =>
                d.Status != DeliveryStatus.Completed &&
                d.Status != DeliveryStatus.Cancelled);

        var list = await query.OrderByDescending(d => d.CreatedAt).ToListAsync();
        return _mapper.Map<IEnumerable<DeliveryDto>>(list);
    }

    // ── Transitions ────────────────────────────────────────────────────────

    public Task<DeliveryDto?> MarkReceivedAsync(int id, string? userId) =>
        TransitionAsync(id, DeliveryStatus.Received, userId, new[] { DeliveryStatus.Placed });

    public Task<DeliveryDto?> MarkConfirmedAsync(int id, string? userId) =>
        TransitionAsync(id, DeliveryStatus.Confirmed, userId, new[] { DeliveryStatus.Placed, DeliveryStatus.Received });

    public async Task<DeliveryDto?> AssignRiderAsync(int id, int riderId, string? userId)
    {
        var d = await LoadForUpdate(id);
        if (d == null) return null;

        // Allow assign from Confirmed/Received, and re-assign from Assigned
        // (supports the "rider didn't accept in 10 min" reassignment path).
        var allowed = new[] { DeliveryStatus.Received, DeliveryStatus.Confirmed, DeliveryStatus.Assigned };
        GuardTransition(d.Status, DeliveryStatus.Assigned, allowed);

        var rider = await _db.Riders.FirstOrDefaultAsync(r => r.Id == riderId && !r.IsDeleted && r.IsActive)
            ?? throw new InvalidOperationException("Rider not found or inactive.");

        var from = d.Status;
        d.RiderId = rider.Id;
        d.AssignedAt = DateTime.UtcNow;
        d.WaitingSince = DateTime.UtcNow; // 10-min rider-accept window starts now
        d.AcceptedAt = null;              // reset on (re)assign
        d.Status = DeliveryStatus.Assigned;
        d.UpdatedAt = DateTime.UtcNow;
        AddHistory(d, from, DeliveryStatus.Assigned, userId, $"Assigned to rider {rider.FullName}");

        await _db.SaveChangesAsync();
        return await GetByIdAsync(d.Id);
    }

    public async Task<DeliveryDto?> AcceptAssignmentAsync(int id, int riderId, string? userId)
    {
        var d = await LoadForUpdate(id);
        if (d == null) return null;
        if (d.RiderId != riderId) throw new InvalidOperationException("This delivery is not assigned to you.");
        GuardTransition(d.Status, DeliveryStatus.Assigned, new[] { DeliveryStatus.Assigned });

        d.AcceptedAt = DateTime.UtcNow;
        d.WaitingSince = null; // accept stops the 10-min clock
        d.UpdatedAt = DateTime.UtcNow;
        AddHistory(d, d.Status, d.Status, userId, "Rider accepted assignment");

        await _db.SaveChangesAsync();
        return await GetByIdAsync(d.Id);
    }

    public async Task<DeliveryDto?> RejectAssignmentAsync(int id, int riderId, string? reason, string? userId)
    {
        var d = await LoadForUpdate(id);
        if (d == null) return null;
        if (d.RiderId != riderId) throw new InvalidOperationException("This delivery is not assigned to you.");
        GuardTransition(d.Status, DeliveryStatus.Confirmed, new[] { DeliveryStatus.Assigned });

        var from = d.Status;
        d.RiderId = null;
        d.AssignedAt = null;
        d.AcceptedAt = null;
        d.WaitingSince = null;
        d.Status = DeliveryStatus.Confirmed; // bounces back to the confirmed pool
        d.UpdatedAt = DateTime.UtcNow;
        AddHistory(d, from, DeliveryStatus.Confirmed, userId, $"Rider rejected: {reason ?? "no reason given"}");

        await _db.SaveChangesAsync();
        return await GetByIdAsync(d.Id);
    }

    public async Task<DeliveryDto?> StartDeliveryAsync(int id, int riderId, string? userId)
    {
        var d = await LoadForUpdate(id);
        if (d == null) return null;
        if (d.RiderId != riderId) throw new InvalidOperationException("This delivery is not assigned to you.");
        GuardTransition(d.Status, DeliveryStatus.OutForDelivery, new[] { DeliveryStatus.Assigned });
        if (d.AcceptedAt == null) throw new InvalidOperationException("Accept the assignment before starting the trip.");

        var from = d.Status;
        var now = DateTime.UtcNow;
        d.OutForDeliveryAt = now;
        d.EstimatedDeliveryAt = now.Add(DeliveryEta);
        d.Status = DeliveryStatus.OutForDelivery;
        d.UpdatedAt = now;
        AddHistory(d, from, DeliveryStatus.OutForDelivery, userId, "Rider started trip");

        await _db.SaveChangesAsync();
        return await GetByIdAsync(d.Id);
    }

    public async Task<DeliveryDto?> MarkDeliveredAsync(int id, int riderId, string? userId)
    {
        var d = await LoadForUpdate(id);
        if (d == null) return null;
        if (d.RiderId != riderId) throw new InvalidOperationException("This delivery is not assigned to you.");
        GuardTransition(d.Status, DeliveryStatus.Delivered, new[] { DeliveryStatus.OutForDelivery });

        var from = d.Status;
        d.DeliveredAt = DateTime.UtcNow;
        d.Status = DeliveryStatus.Delivered;
        d.UpdatedAt = DateTime.UtcNow;
        AddHistory(d, from, DeliveryStatus.Delivered, userId, "Rider marked delivered");

        await _db.SaveChangesAsync();
        return await GetByIdAsync(d.Id);
    }

    public async Task<DeliveryDto?> CompleteAsync(int id, string? userId)
    {
        var d = await LoadForUpdate(id);
        if (d == null) return null;
        GuardTransition(d.Status, DeliveryStatus.Completed, new[] { DeliveryStatus.Delivered });

        var from = d.Status;
        d.CompletedAt = DateTime.UtcNow;
        d.Status = DeliveryStatus.Completed;
        d.UpdatedAt = DateTime.UtcNow;
        AddHistory(d, from, DeliveryStatus.Completed, userId, "Delivery completed");

        await _db.SaveChangesAsync();
        return await GetByIdAsync(d.Id);
    }

    public async Task<DeliveryDto?> CancelAsync(int id, string? reason, string? userId)
    {
        var d = await LoadForUpdate(id);
        if (d == null) return null;
        if (d.Status == DeliveryStatus.Completed || d.Status == DeliveryStatus.Cancelled)
            throw new InvalidOperationException($"Cannot cancel a delivery that is already {d.Status}.");

        var from = d.Status;
        d.CancelledAt = DateTime.UtcNow;
        d.CancelReason = reason;
        d.Status = DeliveryStatus.Cancelled;
        d.UpdatedAt = DateTime.UtcNow;
        AddHistory(d, from, DeliveryStatus.Cancelled, userId, reason ?? "Cancelled");

        await _db.SaveChangesAsync();
        return await GetByIdAsync(d.Id);
    }

    // ── Helpers ────────────────────────────────────────────────────────────

    // Shared transition for simple status-only hops (Received, Confirmed) where
    // the only side effect is stamping the status + writing history.
    private async Task<DeliveryDto?> TransitionAsync(int id, DeliveryStatus target, string? userId, DeliveryStatus[] allowedFrom)
    {
        var d = await LoadForUpdate(id);
        if (d == null) return null;
        GuardTransition(d.Status, target, allowedFrom);

        var from = d.Status;
        d.Status = target;
        d.UpdatedAt = DateTime.UtcNow;
        AddHistory(d, from, target, userId, null);

        await _db.SaveChangesAsync();
        return await GetByIdAsync(d.Id);
    }

    private Task<Delivery?> LoadForUpdate(int id) =>
        _db.Deliveries.FirstOrDefaultAsync(d => d.Id == id && !d.IsDeleted);

    private static void GuardTransition(DeliveryStatus current, DeliveryStatus target, DeliveryStatus[] allowedFrom)
    {
        if (!allowedFrom.Contains(current))
            throw new InvalidOperationException(
                $"Cannot transition from {current} to {target}. Allowed from: {string.Join(", ", allowedFrom)}.");
    }

    private static void AddHistory(Delivery d, DeliveryStatus? from, DeliveryStatus to, string? userId, string? reason)
    {
        d.History.Add(new DeliveryStatusHistory
        {
            FromStatus = from,
            ToStatus = to,
            ChangedAt = DateTime.UtcNow,
            ChangedByUserId = userId,
            Reason = reason
        });
    }

    private IQueryable<Delivery> BaseQuery() =>
        _db.Deliveries
            .Include(d => d.Order)!.ThenInclude(o => o!.Customer)
            .Include(d => d.Order)!.ThenInclude(o => o!.Items)
            .Include(d => d.Rider)
            .Include(d => d.History)
            .Where(d => !d.IsDeleted)
            .AsNoTracking();
}
