using MorganSmartMart.Application.Common.Models;
using MorganSmartMart.Application.DTOs.Orders;
using MorganSmartMart.Domain.Enums;

namespace MorganSmartMart.Application.Services;

public interface IOrderService
{
    Task<OrderDto> CreateOrderAsync(CreateOrderDto dto, string? cashierUserId);
    Task<PagedResult<OrderDto>> GetAllAsync(DateTime? fromDate = null, DateTime? toDate = null, int? customerId = null, OrderStatus? status = null, string? search = null, int? page = null, int? pageSize = null);
    Task<OrderDto?> GetByIdAsync(int id);
    Task<OrderDto?> CancelAsync(int id);
    Task<OrderDto?> RefundAsync(int id);
    Task<DailySummaryDto> GetDailySummaryAsync(DateTime date);
}
