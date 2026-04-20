using MorganSmartMart.Domain.Common;
using MorganSmartMart.Domain.Enums;

namespace MorganSmartMart.Domain.Entities;

public class Delivery : BaseEntity
{
    public int OrderId { get; set; }
    public Order? Order { get; set; }

    public int? RiderId { get; set; }
    public Rider? Rider { get; set; }

    public DeliveryStatus Status { get; set; } = DeliveryStatus.Placed;

    // Shipping snapshot captured at checkout — independent of the Customer record
    // so historical deliveries are not affected when the customer profile changes.
    public string RecipientName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string AddressLine { get; set; } = string.Empty;
    public string? City { get; set; }
    public string? DeliveryNotes { get; set; }

    // Lifecycle timestamps — drive the two countdowns.
    //   WaitingSince     → set on Assigned; used for 10-min rider-accept window.
    //   OutForDeliveryAt → set when rider starts trip; drives 20-min customer ETA.
    public DateTime? WaitingSince { get; set; }
    public DateTime? AssignedAt { get; set; }
    public DateTime? AcceptedAt { get; set; }
    public DateTime? OutForDeliveryAt { get; set; }
    public DateTime? EstimatedDeliveryAt { get; set; }
    public DateTime? DeliveredAt { get; set; }
    public DateTime? CompletedAt { get; set; }
    public DateTime? CancelledAt { get; set; }
    public string? CancelReason { get; set; }

    public ICollection<DeliveryStatusHistory> History { get; set; } = new List<DeliveryStatusHistory>();
}
