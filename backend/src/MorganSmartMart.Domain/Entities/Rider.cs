using MorganSmartMart.Domain.Common;
using MorganSmartMart.Domain.Enums;

namespace MorganSmartMart.Domain.Entities;

public class Rider : BaseEntity
{
    public string FullName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string? Email { get; set; }

    // Optional link to an AspNet Identity user so the rider can sign in.
    // Stored as string (IdentityUser.Id) rather than a navigation property
    // because ApplicationUser lives in the Infrastructure project.
    public string? UserId { get; set; }

    public RiderVehicleType VehicleType { get; set; } = RiderVehicleType.Bike;
    public string? VehicleNumber { get; set; }

    public bool IsAvailable { get; set; } = true;
    public DateTime? LastSeenAt { get; set; }
}
