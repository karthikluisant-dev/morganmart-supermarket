using MorganSmartMart.Application.Common.Models;
using MorganSmartMart.Application.DTOs.Delivery;
using MorganSmartMart.Domain.Enums;

namespace MorganSmartMart.Application.Services;

public interface IDeliveryService
{
    Task<PagedResult<DeliveryDto>> GetAllAsync(DeliveryStatus? status = null, int? riderId = null, string? search = null, int? page = null, int? pageSize = null);
    Task<DeliveryDto?> GetByIdAsync(int id);
    Task<DeliveryDto?> GetByOrderIdAsync(int orderId);
    Task<IEnumerable<DeliveryDto>> GetForRiderAsync(int riderId, bool activeOnly = true);
    Task<IEnumerable<DeliveryDto>> GetForCustomerAsync(int customerId, bool activeOnly = false);

    // Lifecycle transitions — all enforce the Placed → Received → Confirmed →
    // Assigned → OutForDelivery → Delivered → Completed state machine.
    // Cancel is allowed from any non-terminal state. Each successful call
    // writes a DeliveryStatusHistory row for the audit trail.
    Task<DeliveryDto?> MarkReceivedAsync(int id, string? changedByUserId);
    Task<DeliveryDto?> MarkConfirmedAsync(int id, string? changedByUserId);
    Task<DeliveryDto?> AssignRiderAsync(int id, int riderId, string? changedByUserId);
    Task<DeliveryDto?> AcceptAssignmentAsync(int id, int riderId, string? changedByUserId);
    Task<DeliveryDto?> RejectAssignmentAsync(int id, int riderId, string? reason, string? changedByUserId);
    Task<DeliveryDto?> StartDeliveryAsync(int id, int riderId, string? changedByUserId);
    Task<DeliveryDto?> MarkDeliveredAsync(int id, int riderId, string? changedByUserId);
    Task<DeliveryDto?> CompleteAsync(int id, string? changedByUserId);
    Task<DeliveryDto?> CancelAsync(int id, string? reason, string? changedByUserId);
}
