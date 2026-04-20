namespace MorganSmartMart.Application.DTOs.Analytics;

public class DashboardDto
{
    public decimal TodaySales { get; set; }
    public int TodayOrders { get; set; }
    public decimal MonthSales { get; set; }
    public int MonthOrders { get; set; }
    public int TotalProducts { get; set; }
    public int LowStockCount { get; set; }
    public int TotalCustomers { get; set; }
    public decimal InventoryValue { get; set; }
}

public class SalesReportRowDto
{
    public DateTime Date { get; set; }
    public int OrderCount { get; set; }
    public decimal GrossSales { get; set; }
    public decimal Discounts { get; set; }
    public decimal Tax { get; set; }
    public decimal NetSales { get; set; }
}

public class TopProductDto
{
    public int ProductId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public string SKU { get; set; } = string.Empty;
    public decimal QuantitySold { get; set; }
    public decimal Revenue { get; set; }
}

public class TopCustomerDto
{
    public int CustomerId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public int OrderCount { get; set; }
    public decimal TotalSpent { get; set; }
}

public class InventoryReportRowDto
{
    public int ProductId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public string SKU { get; set; } = string.Empty;
    public string? CategoryName { get; set; }
    public string? BrandName { get; set; }
    public decimal Quantity { get; set; }
    public decimal ReorderLevel { get; set; }
    public decimal CostPrice { get; set; }
    public decimal StockValue { get; set; }
    public bool IsLowStock { get; set; }
}

public class ProfitReportDto
{
    public DateTime FromDate { get; set; }
    public DateTime ToDate { get; set; }
    public decimal Revenue { get; set; }
    public decimal Cost { get; set; }
    public decimal GrossProfit { get; set; }
    public decimal Margin { get; set; }
}

public class PaymentMethodBreakdownDto
{
    public string PaymentMethod { get; set; } = string.Empty;
    public int OrderCount { get; set; }
    public decimal Total { get; set; }
}
