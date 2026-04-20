using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MorganSmartMart.Application.Services;

namespace MorganSmartMart.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin,Manager")]
public class AnalyticsController : ControllerBase
{
    private readonly IAnalyticsService _service;
    public AnalyticsController(IAnalyticsService service) => _service = service;

    [HttpGet("dashboard")]
    public async Task<IActionResult> Dashboard()
        => Ok(await _service.GetDashboardAsync());

    [HttpGet("sales-report")]
    public async Task<IActionResult> SalesReport([FromQuery] DateTime fromDate, [FromQuery] DateTime toDate)
        => Ok(await _service.GetSalesReportAsync(fromDate, toDate));

    [HttpGet("top-products")]
    public async Task<IActionResult> TopProducts([FromQuery] DateTime fromDate, [FromQuery] DateTime toDate, [FromQuery] int top = 10)
        => Ok(await _service.GetTopProductsAsync(fromDate, toDate, top));

    [HttpGet("top-customers")]
    public async Task<IActionResult> TopCustomers([FromQuery] DateTime fromDate, [FromQuery] DateTime toDate, [FromQuery] int top = 10)
        => Ok(await _service.GetTopCustomersAsync(fromDate, toDate, top));

    [HttpGet("inventory-report")]
    public async Task<IActionResult> InventoryReport([FromQuery] int? warehouseId)
        => Ok(await _service.GetInventoryReportAsync(warehouseId));

    [HttpGet("profit-report")]
    public async Task<IActionResult> ProfitReport([FromQuery] DateTime fromDate, [FromQuery] DateTime toDate)
        => Ok(await _service.GetProfitReportAsync(fromDate, toDate));

    [HttpGet("payment-breakdown")]
    public async Task<IActionResult> PaymentBreakdown([FromQuery] DateTime fromDate, [FromQuery] DateTime toDate)
        => Ok(await _service.GetPaymentBreakdownAsync(fromDate, toDate));
}
