using MorganSmartMart.Domain.Common;
using MorganSmartMart.Domain.Enums;

namespace MorganSmartMart.Domain.Entities;

public class DeliveryStatusHistory : BaseEntity
{
    public int DeliveryId { get; set; }
    public Delivery? Delivery { get; set; }

    public DeliveryStatus? FromStatus { get; set; }
    public DeliveryStatus ToStatus { get; set; }
    public DateTime ChangedAt { get; set; } = DateTime.UtcNow;
    public string? ChangedByUserId { get; set; }
    public string? Reason { get; set; }
}