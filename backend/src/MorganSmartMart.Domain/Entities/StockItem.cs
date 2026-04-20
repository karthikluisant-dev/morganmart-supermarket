using MorganSmartMart.Domain.Common;

namespace MorganSmartMart.Domain.Entities;

public class StockItem : BaseEntity
{
    public int ProductId { get; set; }
    public Product? Product { get; set; }

    public int WarehouseId { get; set; }
    public Warehouse? Warehouse { get; set; }

    public decimal Quantity { get; set; }
    public decimal ReorderLevel { get; set; }
    public decimal MaxLevel { get; set; }
}
