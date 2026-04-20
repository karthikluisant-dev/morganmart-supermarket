namespace MorganSmartMart.Application.DTOs.Subcategories;

public class SubcategoryDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public int CategoryId { get; set; }
    public string? CategoryName { get; set; }
    public bool IsActive { get; set; }
}

public class CreateSubcategoryDto
{
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public int CategoryId { get; set; }
}

public class UpdateSubcategoryDto : CreateSubcategoryDto
{
    public bool IsActive { get; set; } = true;
}
