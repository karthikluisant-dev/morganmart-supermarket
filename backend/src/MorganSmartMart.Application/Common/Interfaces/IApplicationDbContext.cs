using Microsoft.EntityFrameworkCore;
using MorganSmartMart.Domain.Entities;

namespace MorganSmartMart.Application.Common.Interfaces;

public interface IApplicationDbContext
{
    DbSet<Brand> Brands { get; }
    DbSet<Category> Categories { get; }
    DbSet<Subcategory> Subcategories { get; }
    DbSet<Product> Products { get; }
    DbSet<Warehouse> Warehouses { get; }
    DbSet<StockItem> StockItems { get; }
    DbSet<StockMovement> StockMovements { get; }
    DbSet<Customer> Customers { get; }
    DbSet<LoyaltyTransaction> LoyaltyTransactions { get; }
    DbSet<Order> Orders { get; }
    DbSet<OrderItem> OrderItems { get; }
    DbSet<Employee> Employees { get; }
    DbSet<Shift> Shifts { get; }
    DbSet<Attendance> Attendances { get; }
    DbSet<Rider> Riders { get; }
    DbSet<Delivery> Deliveries { get; }
    DbSet<DeliveryStatusHistory> DeliveryStatusHistory { get; }
    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
