using MorganSmartMart.Domain.Common;

namespace MorganSmartMart.Domain.Entities;

public class Subcategory : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }

    public int CategoryId { get; set; }
    public Category? Category { get; set; }

    public ICollection<Product> Products { get; set; } = new List<Product>();
}
