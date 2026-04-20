namespace MorganSmartMart.Domain.Enums;

public enum DeliveryStatus
{
    Placed = 1,
    Received = 2,
    Confirmed = 3,
    Assigned = 4,
    Waiting = 5,
    OutForDelivery = 6,
    Delivered = 7,
    Completed = 8,
    Cancelled = 9
}

public enum RiderVehicleType
{
    Bike = 1,
    Scooter = 2,
    Car = 3,
    Bicycle = 4,
    OnFoot = 5
}