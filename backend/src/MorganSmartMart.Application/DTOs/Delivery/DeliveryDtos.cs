using MorganSmartMart.Application.DTOs.Orders;
using MorganSmartMart.Domain.Enums;

namespace MorganSmartMart.Application.DTOs.Delivery;

public class RiderDto
{
    public int Id { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string? Email { get; set; }
    public string? UserId { get; set; }
    public RiderVehicleType VehicleType { get; set; }
    public string? VehicleNumber { get; set; }
    public bool IsAvailable { get; set; }
    public bool IsActive { get; set; }
    public DateTime? LastSeenAt { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class CreateRiderDto
{
    public string FullName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string? Email { get; set; }
    public RiderVehicleType VehicleType { get; set; } = RiderVehicleType.Bike;
    public string? VehicleNumber { get; set; }
    public string? Password { get; set; }
}

public class UpdateRiderDto
{
    public string FullName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string? Email { get; set; }
    public RiderVehicleType VehicleType { get; set; }
    public string? VehicleNumber { get; set; }
    public bool IsActive { get; set; } = true;
    public bool IsAvailable { get; set; } = true;
}

public class DeliveryStatusHistoryDto
{
    public int Id { get; set; }
    public DeliveryStatus? FromStatus { get; set; }
    public DeliveryStatus ToStatus { get; set; }
    public DateTime ChangedAt { get; set; }
    public string? ChangedByUserId { get; set; }
    public string? Reason { get; set; }
}

public class DeliveryDto
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public string? OrderNumber { get; set; }
    public DateTime OrderDate { get; set; }
    public decimal OrderTotal { get; set; }

    public int? RiderId { get; set; }
    public string? RiderName { get; set; }
    public string? RiderPhone { get; set; }

    public int? CustomerId { get; set; }
    public string? CustomerName { get; set; }

    public DeliveryStatus Status { get; set; }

    public string RecipientName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string AddressLine { get; set; } = string.Empty;
    public string? City { get; set; }
    public string? DeliveryNotes { get; set; }

    public DateTime? WaitingSince { get; set; }
    public DateTime? AssignedAt { get; set; }
    public DateTime? AcceptedAt { get; set; }
    public DateTime? OutForDeliveryAt { get; set; }
    public DateTime? EstimatedDeliveryAt { get; set; }
    public DateTime? DeliveredAt { get; set; }
    public DateTime? CompletedAt { get; set; }
    public DateTime? CancelledAt { get; set; }
    public string? CancelReason { get; set; }

    public DateTime CreatedAt { get; set; }
    public List<OrderItemDto> Items { get; set; } = new();
    public List<DeliveryStatusHistoryDto> History { get; set; } = new();
}

// Shipping info supplied at checkout — attached to CreateOrderDto when the
// caller sets RequiresDelivery = true. When RequiresDelivery is false the
// backend treats the order as an in-store/POS sale (no Delivery row).
public class DeliveryRequestDto
{
    public string RecipientName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string AddressLine { get; set; } = string.Empty;
    public string? City { get; set; }
    public string? DeliveryNotes { get; set; }
}

public class AssignRiderDto
{
    public int RiderId { get; set; }
}

public class CancelDeliveryDto
{
    public string? Reason { get; set; }
}
