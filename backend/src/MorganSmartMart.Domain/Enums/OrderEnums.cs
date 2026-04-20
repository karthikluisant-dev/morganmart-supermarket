namespace MorganSmartMart.Domain.Enums;

public enum OrderStatus
{
    Pending = 1,
    Completed = 2,
    Cancelled = 3,
    Refunded = 4,
    Held = 5
}

public enum PaymentMethod
{
    Cash = 1,
    Card = 2,
    UPI = 3,
    LoyaltyPoints = 4,
    Mixed = 5
}
