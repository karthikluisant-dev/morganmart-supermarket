using MorganSmartMart.Domain.Common;
using MorganSmartMart.Domain.Enums;

namespace MorganSmartMart.Domain.Entities;

public class LoyaltyTransaction : BaseEntity
{
    public int CustomerId { get; set; }
    public Customer? Customer { get; set; }

    public LoyaltyTransactionType TransactionType { get; set; }
    public int Points { get; set; }   // positive = add, negative = deduct
    public string? ReferenceNo { get; set; }
    public string? Notes { get; set; }
    public DateTime TransactionDate { get; set; } = DateTime.UtcNow;
}
