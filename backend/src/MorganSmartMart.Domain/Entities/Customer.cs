using MorganSmartMart.Domain.Common;
using MorganSmartMart.Domain.Enums;

namespace MorganSmartMart.Domain.Entities;

public class Customer : BaseEntity
{
    public string Code { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string? Email { get; set; }
    public DateTime? DateOfBirth { get; set; }
    public string? Gender { get; set; }
    public string? Address { get; set; }
    public string? City { get; set; }
    public DateTime JoinedDate { get; set; } = DateTime.UtcNow;

    public LoyaltyTier LoyaltyTier { get; set; } = LoyaltyTier.Bronze;
    public int LoyaltyPoints { get; set; }
    public decimal TotalSpent { get; set; }

    public ICollection<LoyaltyTransaction> LoyaltyTransactions { get; set; } = new List<LoyaltyTransaction>();
}
