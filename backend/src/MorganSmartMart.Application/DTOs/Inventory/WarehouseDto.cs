namespace MorganSmartMart.Application.DTOs.Inventory;

public class WarehouseDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Location { get; set; }
    public string? ContactNumber { get; set; }
    public bool IsActive { get; set; }
}

public class CreateWarehouseDto
{
    public string Name { get; set; } = string.Empty;
    public string? Location { get; set; }
    public string? ContactNumber { get; set; }
}

public class UpdateWarehouseDto : CreateWarehouseDto
{
    public bool IsActive { get; set; } = true;
}
