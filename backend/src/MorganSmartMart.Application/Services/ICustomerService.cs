using MorganSmartMart.Application.Common.Models;
using MorganSmartMart.Application.DTOs.Customers;

namespace MorganSmartMart.Application.Services;

public interface ICustomerService
{
    Task<PagedResult<CustomerDto>> GetAllAsync(string? search = null, int? page = null, int? pageSize = null);
    Task<CustomerDto?> GetByIdAsync(int id);
    Task<CustomerDto?> GetByPhoneAsync(string phone);
    Task<CustomerDto?> GetByEmailAsync(string email);
    Task<CustomerDto> CreateAsync(CreateCustomerDto dto);
    Task<CustomerDto?> UpdateAsync(int id, UpdateCustomerDto dto);
    Task<bool> DeleteAsync(int id);

    Task<LoyaltyBalanceDto?> GetLoyaltyAsync(int customerId);
    Task<LoyaltyTransactionDto?> EarnPointsAsync(int customerId, LoyaltyActionDto dto);
    Task<LoyaltyTransactionDto?> RedeemPointsAsync(int customerId, LoyaltyActionDto dto);
}
