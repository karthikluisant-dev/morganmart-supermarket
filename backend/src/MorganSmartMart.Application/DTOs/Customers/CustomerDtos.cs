using MorganSmartMart.Domain.Enums;

namespace MorganSmartMart.Application.DTOs.Customers;

public class CustomerDto
{
    public int Id { get; set; }
    public string Code { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string? Email { get; set; }
    public DateTime? DateOfBirth { get; set; }
    public string? Gender { get; set; }
    public string? Address { get; set; }
    public string? City { get; set; }
    public DateTime JoinedDate { get; set; }
    public LoyaltyTier LoyaltyTier { get; set; }
    public int LoyaltyPoints { get; set; }
    public decimal TotalSpent { get; set; }
    public bool IsActive { get; set; }
}

public class CreateCustomerDto
{
    public string FullName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string? Email { get; set; }
    public DateTime? DateOfBirth { get; set; }
    public string? Gender { get; set; }
    public string? Address { get; set; }
    public string? City { get; set; }
}

public class UpdateCustomerDto : CreateCustomerDto
{
    public bool IsActive { get; set; } = true;
}

public class LoyaltyTransactionDto
{
    public int Id { get; set; }
    public int CustomerId { get; set; }
    public LoyaltyTransactionType TransactionType { get; set; }
    public int Points { get; set; }
    public string? ReferenceNo { get; set; }
    public string? Notes { get; set; }
    public DateTime TransactionDate { get; set; }
}

public class LoyaltyActionDto
{
    public int Points { get; set; }
    public string? ReferenceNo { get; set; }
    public string? Notes { get; set; }
}

public class LoyaltyBalanceDto
{
    public int CustomerId { get; set; }
    public string? FullName { get; set; }
    public LoyaltyTier Tier { get; set; }
    public int Points { get; set; }
    public decimal TotalSpent { get; set; }
    public IEnumerable<LoyaltyTransactionDto> History { get; set; } = new List<LoyaltyTransactionDto>();
}
