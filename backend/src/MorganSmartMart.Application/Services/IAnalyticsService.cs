using MorganSmartMart.Application.DTOs.Analytics;

namespace MorganSmartMart.Application.Services;

public interface IAnalyticsService
{
    Task<DashboardDto> GetDashboardAsync();
    Task<IEnumerable<SalesReportRowDto>> GetSalesReportAsync(DateTime fromDate, DateTime toDate);
    Task<IEnumerable<TopProductDto>> GetTopProductsAsync(DateTime fromDate, DateTime toDate, int top = 10);
    Task<IEnumerable<TopCustomerDto>> GetTopCustomersAsync(DateTime fromDate, DateTime toDate, int top = 10);
    Task<IEnumerable<InventoryReportRowDto>> GetInventoryReportAsync(int? warehouseId = null);
    Task<ProfitReportDto> GetProfitReportAsync(DateTime fromDate, DateTime toDate);
    Task<IEnumerable<PaymentMethodBreakdownDto>> GetPaymentBreakdownAsync(DateTime fromDate, DateTime toDate);
}
