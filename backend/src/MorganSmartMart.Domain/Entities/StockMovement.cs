using MorganSmartMart.Domain.Common;
using MorganSmartMart.Domain.Enums;

namespace MorganSmartMart.Domain.Entities;

public class StockMovement : BaseEntity
{
    public int ProductId { get; set; }
    public Product? Product { get; set; }

    public int WarehouseId { get; set; }
    public Warehouse? Warehouse { get; set; }

    public MovementType MovementType { get; set; }
    public decimal Quantity { get; set; }        // positive = stock-in, negative = stock-out
    public decimal UnitCost { get; set; }
    public string? ReferenceNo { get; set; }     // PO number, invoice number, etc.
    public string? Notes { get; set; }
    public DateTime MovementDate { get; set; } = DateTime.UtcNow;
    public string? UserId { get; set; }
}
