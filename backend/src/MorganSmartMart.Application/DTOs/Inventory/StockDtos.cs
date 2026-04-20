using MorganSmartMart.Domain.Enums;

namespace MorganSmartMart.Application.DTOs.Inventory;

public class StockItemDto
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public string? ProductName { get; set; }
    public string? SKU { get; set; }
    public int WarehouseId { get; set; }
    public string? WarehouseName { get; set; }
    public decimal Quantity { get; set; }
    public decimal ReorderLevel { get; set; }
    public decimal MaxLevel { get; set; }
    public bool IsLowStock => Quantity <= ReorderLevel;
}

public class UpdateStockLevelsDto
{
    public int ProductId { get; set; }
    public int WarehouseId { get; set; }
    public decimal ReorderLevel { get; set; }
    public decimal MaxLevel { get; set; }
}

public class StockMovementDto
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public string? ProductName { get; set; }
    public string? SKU { get; set; }
    public int WarehouseId { get; set; }
    public string? WarehouseName { get; set; }
    public MovementType MovementType { get; set; }
    public decimal Quantity { get; set; }
    public decimal UnitCost { get; set; }
    public string? ReferenceNo { get; set; }
    public string? Notes { get; set; }
    public DateTime MovementDate { get; set; }
    public string? UserId { get; set; }
}

public class CreateStockMovementDto
{
    public int ProductId { get; set; }
    public int WarehouseId { get; set; }
    public MovementType MovementType { get; set; }
    public decimal Quantity { get; set; }
    public decimal UnitCost { get; set; }
    public string? ReferenceNo { get; set; }
    public string? Notes { get; set; }
}

public class StockValuationDto
{
    public int WarehouseId { get; set; }
    public string? WarehouseName { get; set; }
    public decimal TotalItems { get; set; }
    public decimal TotalValue { get; set; }
}
