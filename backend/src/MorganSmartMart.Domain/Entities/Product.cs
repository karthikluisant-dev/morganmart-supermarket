using MorganSmartMart.Domain.Common;

namespace MorganSmartMart.Domain.Entities;

public class Product : BaseEntity
{
    public string SKU { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string? Barcode { get; set; }
    public string? ImageUrl { get; set; }
    public string Unit { get; set; } = "PCS"; // PCS, KG, LTR, etc.

    public decimal MRP { get; set; }
    public decimal SellingPrice { get; set; }
    public decimal CostPrice { get; set; }
    public decimal TaxPercent { get; set; }

    public int BrandId { get; set; }
    public Brand? Brand { get; set; }

    public int SubcategoryId { get; set; }
    public Subcategory? Subcategory { get; set; }
}
