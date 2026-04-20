namespace MorganSmartMart.Application.DTOs.Products;

public class ProductDto
{
    public int Id { get; set; }
    public string SKU { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string? Barcode { get; set; }
    public string? ImageUrl { get; set; }
    public string Unit { get; set; } = "PCS";
    public decimal MRP { get; set; }
    public decimal SellingPrice { get; set; }
    public decimal CostPrice { get; set; }
    public decimal TaxPercent { get; set; }
    public int BrandId { get; set; }
    public string? BrandName { get; set; }
    public int SubcategoryId { get; set; }
    public string? SubcategoryName { get; set; }
    public bool IsActive { get; set; }
}

public class CreateProductDto
{
    public string SKU { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string? Barcode { get; set; }
    public string? ImageUrl { get; set; }
    public string Unit { get; set; } = "PCS";
    public decimal MRP { get; set; }
    public decimal SellingPrice { get; set; }
    public decimal CostPrice { get; set; }
    public decimal TaxPercent { get; set; }
    public int BrandId { get; set; }
    public int SubcategoryId { get; set; }
}

public class UpdateProductDto : CreateProductDto
{
    public bool IsActive { get; set; } = true;
}
