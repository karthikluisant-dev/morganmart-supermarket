using Microsoft.EntityFrameworkCore;
using MorganSmartMart.Application.Common.Interfaces;
using MorganSmartMart.Application.DTOs.Analytics;
using MorganSmartMart.Domain.Enums;

namespace MorganSmartMart.Application.Services;

public class AnalyticsService : IAnalyticsService
{
    private readonly IApplicationDbContext _db;

    public AnalyticsService(IApplicationDbContext db)
    {
        _db = db;
    }

    public async Task<DashboardDto> GetDashboardAsync()
    {
        var today = DateTime.UtcNow.Date;
        var monthStart = new DateTime(today.Year, today.Month, 1);
        var tomorrow = today.AddDays(1);

        var completedOrders = _db.Orders.Where(o => !o.IsDeleted && o.Status == OrderStatus.Completed);

        var todayOrders = await completedOrders.Where(o => o.OrderDate >= today && o.OrderDate < tomorrow).ToListAsync();
        var monthOrders = await completedOrders.Where(o => o.OrderDate >= monthStart && o.OrderDate < tomorrow).ToListAsync();

        var totalProducts = await _db.Products.CountAsync(p => !p.IsDeleted);
        var lowStockCount = await _db.StockItems.CountAsync(s => !s.IsDeleted && s.Quantity <= s.ReorderLevel);
        var totalCustomers = await _db.Customers.CountAsync(c => !c.IsDeleted);

        var inventoryValue = await _db.StockItems
            .Where(s => !s.IsDeleted)
            .Include(s => s.Product)
            .SumAsync(s => s.Quantity * (s.Product != null ? s.Product.CostPrice : 0));

        return new DashboardDto
        {
            TodaySales = todayOrders.Sum(o => o.TotalAmount),
            TodayOrders = todayOrders.Count,
            MonthSales = monthOrders.Sum(o => o.TotalAmount),
            MonthOrders = monthOrders.Count,
            TotalProducts = totalProducts,
            LowStockCount = lowStockCount,
            TotalCustomers = totalCustomers,
            InventoryValue = inventoryValue
        };
    }

    public async Task<IEnumerable<SalesReportRowDto>> GetSalesReportAsync(DateTime fromDate, DateTime toDate)
    {
        var start = fromDate.Date;
        var end = toDate.Date.AddDays(1);

        var orders = await _db.Orders
            .Where(o => !o.IsDeleted && o.Status == OrderStatus.Completed && o.OrderDate >= start && o.OrderDate < end)
            .AsNoTracking()
            .ToListAsync();

        return orders
            .GroupBy(o => o.OrderDate.Date)
            .Select(g => new SalesReportRowDto
            {
                Date = g.Key,
                OrderCount = g.Count(),
                GrossSales = g.Sum(o => o.SubTotal),
                Discounts = g.Sum(o => o.DiscountAmount),
                Tax = g.Sum(o => o.TaxAmount),
                NetSales = g.Sum(o => o.TotalAmount)
            })
            .OrderBy(r => r.Date)
            .ToList();
    }

    public async Task<IEnumerable<TopProductDto>> GetTopProductsAsync(DateTime fromDate, DateTime toDate, int top = 10)
    {
        var start = fromDate.Date;
        var end = toDate.Date.AddDays(1);

        var items = await _db.OrderItems
            .Include(i => i.Order)
            .Where(i => !i.IsDeleted && i.Order != null && i.Order.Status == OrderStatus.Completed
                        && i.Order.OrderDate >= start && i.Order.OrderDate < end)
            .AsNoTracking()
            .ToListAsync();

        return items
            .GroupBy(i => new { i.ProductId, i.ProductName, i.SKU })
            .Select(g => new TopProductDto
            {
                ProductId = g.Key.ProductId,
                ProductName = g.Key.ProductName,
                SKU = g.Key.SKU,
                QuantitySold = g.Sum(x => x.Quantity),
                Revenue = g.Sum(x => x.LineTotal)
            })
            .OrderByDescending(x => x.Revenue)
            .Take(top)
            .ToList();
    }

    public async Task<IEnumerable<TopCustomerDto>> GetTopCustomersAsync(DateTime fromDate, DateTime toDate, int top = 10)
    {
        var start = fromDate.Date;
        var end = toDate.Date.AddDays(1);

        var orders = await _db.Orders
            .Include(o => o.Customer)
            .Where(o => !o.IsDeleted && o.Status == OrderStatus.Completed && o.CustomerId != null
                        && o.OrderDate >= start && o.OrderDate < end)
            .AsNoTracking()
            .ToListAsync();

        return orders
            .GroupBy(o => new
            {
                o.CustomerId,
                FullName = o.Customer != null ? o.Customer.FullName : "",
                Phone = o.Customer != null ? o.Customer.Phone : ""
            })
            .Select(g => new TopCustomerDto
            {
                CustomerId = g.Key.CustomerId ?? 0,
                FullName = g.Key.FullName,
                Phone = g.Key.Phone,
                OrderCount = g.Count(),
                TotalSpent = g.Sum(o => o.TotalAmount)
            })
            .OrderByDescending(x => x.TotalSpent)
            .Take(top)
            .ToList();
    }

    public async Task<IEnumerable<InventoryReportRowDto>> GetInventoryReportAsync(int? warehouseId = null)
    {
        var query = _db.StockItems
            .Include(s => s.Product).ThenInclude(p => p!.Brand)
            .Include(s => s.Product).ThenInclude(p => p!.Subcategory).ThenInclude(sc => sc!.Category)
            .Where(s => !s.IsDeleted);

        if (warehouseId.HasValue) query = query.Where(s => s.WarehouseId == warehouseId.Value);

        var list = await query.AsNoTracking().ToListAsync();

        return list.Select(s => new InventoryReportRowDto
        {
            ProductId = s.ProductId,
            ProductName = s.Product?.Name ?? "",
            SKU = s.Product?.SKU ?? "",
            BrandName = s.Product?.Brand?.Name,
            CategoryName = s.Product?.Subcategory?.Category?.Name,
            Quantity = s.Quantity,
            ReorderLevel = s.ReorderLevel,
            CostPrice = s.Product?.CostPrice ?? 0,
            StockValue = s.Quantity * (s.Product?.CostPrice ?? 0),
            IsLowStock = s.Quantity <= s.ReorderLevel
        }).ToList();
    }

    public async Task<ProfitReportDto> GetProfitReportAsync(DateTime fromDate, DateTime toDate)
    {
        var start = fromDate.Date;
        var end = toDate.Date.AddDays(1);

        var items = await _db.OrderItems
            .Include(i => i.Order)
            .Include(i => i.Product)
            .Where(i => !i.IsDeleted && i.Order != null && i.Order.Status == OrderStatus.Completed
                        && i.Order.OrderDate >= start && i.Order.OrderDate < end)
            .AsNoTracking()
            .ToListAsync();

        var revenue = items.Sum(i => i.LineTotal);
        var cost = items.Sum(i => i.Quantity * (i.Product?.CostPrice ?? 0));
        var profit = revenue - cost;
        var margin = revenue == 0 ? 0 : Math.Round(profit / revenue * 100m, 2);

        return new ProfitReportDto
        {
            FromDate = start,
            ToDate = toDate.Date,
            Revenue = revenue,
            Cost = cost,
            GrossProfit = profit,
            Margin = margin
        };
    }

    public async Task<IEnumerable<PaymentMethodBreakdownDto>> GetPaymentBreakdownAsync(DateTime fromDate, DateTime toDate)
    {
        var start = fromDate.Date;
        var end = toDate.Date.AddDays(1);

        var orders = await _db.Orders
            .Where(o => !o.IsDeleted && o.Status == OrderStatus.Completed && o.OrderDate >= start && o.OrderDate < end)
            .AsNoTracking()
            .ToListAsync();

        return orders
            .GroupBy(o => o.PaymentMethod)
            .Select(g => new PaymentMethodBreakdownDto
            {
                PaymentMethod = g.Key.ToString(),
                OrderCount = g.Count(),
                Total = g.Sum(o => o.TotalAmount)
            })
            .OrderByDescending(x => x.Total)
            .ToList();
    }
}
