using AutoMapper;
using Microsoft.EntityFrameworkCore;
using MorganSmartMart.Application.Common.Interfaces;
using MorganSmartMart.Application.Common.Models;
using MorganSmartMart.Application.DTOs.Orders;
using MorganSmartMart.Domain.Entities;
using MorganSmartMart.Domain.Enums;

namespace MorganSmartMart.Application.Services;

public class OrderService : IOrderService
{
    private readonly IApplicationDbContext _db;
    private readonly IMapper _mapper;

    // 1 point for every 100 currency units spent
    private const decimal PointsEarnRate = 100m;

    public OrderService(IApplicationDbContext db, IMapper mapper)
    {
        _db = db;
        _mapper = mapper;
    }

    public async Task<OrderDto> CreateOrderAsync(CreateOrderDto dto, string? cashierUserId)
    {
        if (dto.Items == null || dto.Items.Count == 0)
            throw new InvalidOperationException("Order must contain at least one item.");

        // Load all products in one query
        var productIds = dto.Items.Select(i => i.ProductId).Distinct().ToList();
        var products = await _db.Products
            .Where(p => productIds.Contains(p.Id) && !p.IsDeleted)
            .ToListAsync();

        if (products.Count != productIds.Count)
            throw new InvalidOperationException("One or more products not found.");

        // Load stock items for availability check
        var stockItems = await _db.StockItems
            .Where(s => productIds.Contains(s.ProductId) && s.WarehouseId == dto.WarehouseId && !s.IsDeleted)
            .ToListAsync();

        var order = new Order
        {
            OrderNumber = $"ORD{DateTime.UtcNow:yyyyMMddHHmmssfff}",
            OrderDate = DateTime.UtcNow,
            CustomerId = dto.CustomerId,
            CashierUserId = cashierUserId,
            WarehouseId = dto.WarehouseId,
            PaymentMethod = dto.PaymentMethod,
            Status = OrderStatus.Completed,
            Notes = dto.Notes,
            LoyaltyPointsRedeemed = dto.LoyaltyPointsRedeemed
        };

        decimal subTotal = 0, taxTotal = 0, lineDiscountTotal = 0;

        foreach (var line in dto.Items)
        {
            var product = products.First(p => p.Id == line.ProductId);
            var unitPrice = line.UnitPriceOverride ?? product.SellingPrice;
            var lineGross = unitPrice * line.Quantity;
            var lineNetBeforeTax = lineGross - line.DiscountAmount;
            var lineTax = Math.Round(lineNetBeforeTax * (product.TaxPercent / 100m), 2);
            var lineTotal = lineNetBeforeTax + lineTax;

            order.Items.Add(new OrderItem
            {
                ProductId = product.Id,
                ProductName = product.Name,
                SKU = product.SKU,
                Quantity = line.Quantity,
                UnitPrice = unitPrice,
                DiscountAmount = line.DiscountAmount,
                TaxPercent = product.TaxPercent,
                TaxAmount = lineTax,
                LineTotal = lineTotal
            });

            subTotal += lineGross;
            lineDiscountTotal += line.DiscountAmount;
            taxTotal += lineTax;

            // Stock movement (Sale = outbound)
            var stock = stockItems.FirstOrDefault(s => s.ProductId == product.Id);
            if (stock == null)
            {
                stock = new StockItem
                {
                    ProductId = product.Id,
                    WarehouseId = dto.WarehouseId,
                    Quantity = 0
                };
                _db.StockItems.Add(stock);
                stockItems.Add(stock);
            }

            if (stock.Quantity < line.Quantity)
                throw new InvalidOperationException($"Insufficient stock for '{product.Name}'. Available: {stock.Quantity}, Required: {line.Quantity}.");

            stock.Quantity -= line.Quantity;
            stock.UpdatedAt = DateTime.UtcNow;

            _db.StockMovements.Add(new StockMovement
            {
                ProductId = product.Id,
                WarehouseId = dto.WarehouseId,
                MovementType = MovementType.Sale,
                Quantity = -line.Quantity,
                UnitCost = product.CostPrice,
                ReferenceNo = order.OrderNumber,
                Notes = "POS Sale",
                MovementDate = DateTime.UtcNow,
                UserId = cashierUserId
            });
        }

        order.SubTotal = subTotal;
        order.DiscountAmount = lineDiscountTotal + dto.OrderDiscount;
        order.TaxAmount = taxTotal;
        order.TotalAmount = subTotal - order.DiscountAmount + taxTotal;
        order.PaidAmount = dto.PaidAmount;
        order.ChangeAmount = Math.Max(0, dto.PaidAmount - order.TotalAmount);

        // Loyalty: redeem + earn
        if (dto.CustomerId.HasValue)
        {
            var customer = await _db.Customers.FirstOrDefaultAsync(c => c.Id == dto.CustomerId.Value && !c.IsDeleted);
            if (customer == null) throw new InvalidOperationException("Customer not found.");

            if (dto.LoyaltyPointsRedeemed > 0)
            {
                if (customer.LoyaltyPoints < dto.LoyaltyPointsRedeemed)
                    throw new InvalidOperationException("Insufficient loyalty points.");
                customer.LoyaltyPoints -= dto.LoyaltyPointsRedeemed;
                _db.LoyaltyTransactions.Add(new LoyaltyTransaction
                {
                    CustomerId = customer.Id,
                    TransactionType = LoyaltyTransactionType.Redeemed,
                    Points = -dto.LoyaltyPointsRedeemed,
                    ReferenceNo = order.OrderNumber,
                    Notes = "POS Redemption"
                });
            }

            var pointsEarned = (int)Math.Floor(order.TotalAmount / PointsEarnRate);
            if (pointsEarned > 0)
            {
                customer.LoyaltyPoints += pointsEarned;
                order.LoyaltyPointsEarned = pointsEarned;
                _db.LoyaltyTransactions.Add(new LoyaltyTransaction
                {
                    CustomerId = customer.Id,
                    TransactionType = LoyaltyTransactionType.Earned,
                    Points = pointsEarned,
                    ReferenceNo = order.OrderNumber,
                    Notes = "POS Earn"
                });
            }

            customer.TotalSpent += order.TotalAmount;
            customer.LoyaltyTier = customer.TotalSpent switch
            {
                >= 100000 => LoyaltyTier.Platinum,
                >= 50000 => LoyaltyTier.Gold,
                >= 10000 => LoyaltyTier.Silver,
                _ => LoyaltyTier.Bronze
            };
        }

        _db.Orders.Add(order);

        // Parallel delivery row — only created when the caller explicitly opts in.
        // POS sales leave RequiresDelivery=false; customer checkout flips it on
        // and supplies shipping info snapshot.
        if (dto.RequiresDelivery)
        {
            if (dto.Delivery == null)
                throw new InvalidOperationException("Delivery details are required when RequiresDelivery is true.");

            var delivery = new Delivery
            {
                Order = order,
                Status = DeliveryStatus.Placed,
                RecipientName = dto.Delivery.RecipientName,
                Phone = dto.Delivery.Phone,
                AddressLine = dto.Delivery.AddressLine,
                City = dto.Delivery.City,
                DeliveryNotes = dto.Delivery.DeliveryNotes
            };
            delivery.History.Add(new DeliveryStatusHistory
            {
                FromStatus = null,
                ToStatus = DeliveryStatus.Placed,
                ChangedByUserId = cashierUserId,
                Reason = "Order placed"
            });
            _db.Deliveries.Add(delivery);
        }

        await _db.SaveChangesAsync();

        return await GetByIdAsync(order.Id) ?? throw new InvalidOperationException("Failed to load created order.");
    }

    public async Task<PagedResult<OrderDto>> GetAllAsync(DateTime? fromDate = null, DateTime? toDate = null, int? customerId = null, OrderStatus? status = null, string? search = null, int? page = null, int? pageSize = null)
    {
        var query = _db.Orders
            .Include(o => o.Customer)
            .Include(o => o.Warehouse)
            .Include(o => o.Items)
            .Where(o => !o.IsDeleted)
            .AsNoTracking();

        if (fromDate.HasValue) query = query.Where(o => o.OrderDate >= fromDate.Value);
        if (toDate.HasValue) query = query.Where(o => o.OrderDate <= toDate.Value);
        if (customerId.HasValue) query = query.Where(o => o.CustomerId == customerId.Value);
        if (status.HasValue) query = query.Where(o => o.Status == status.Value);
        if (!string.IsNullOrWhiteSpace(search))
            query = query.Where(o => o.OrderNumber.Contains(search) || (o.Customer != null && o.Customer.FullName.Contains(search)));

        var total = await query.CountAsync();
        var ordered = query.OrderByDescending(o => o.OrderDate);

        List<Order> list;
        if (page.HasValue && pageSize.HasValue && pageSize.Value > 0)
            list = await ordered.Skip((page.Value - 1) * pageSize.Value).Take(pageSize.Value).ToListAsync();
        else
            list = await ordered.ToListAsync();

        return new PagedResult<OrderDto>
        {
            Items = _mapper.Map<IEnumerable<OrderDto>>(list),
            Total = total,
            Page = page ?? 1,
            PageSize = pageSize.HasValue && pageSize.Value > 0 ? pageSize.Value : total,
            TotalPages = pageSize.HasValue && pageSize.Value > 0 ? (int)Math.Ceiling(total / (double)pageSize.Value) : 1
        };
    }

    public async Task<OrderDto?> GetByIdAsync(int id)
    {
        var o = await _db.Orders
            .Include(x => x.Customer)
            .Include(x => x.Warehouse)
            .Include(x => x.Items)
            .FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);
        return o == null ? null : _mapper.Map<OrderDto>(o);
    }

    public async Task<OrderDto?> CancelAsync(int id) => await ReverseAsync(id, OrderStatus.Cancelled);
    public async Task<OrderDto?> RefundAsync(int id) => await ReverseAsync(id, OrderStatus.Refunded);

    private async Task<OrderDto?> ReverseAsync(int id, OrderStatus newStatus)
    {
        var order = await _db.Orders.Include(o => o.Items).FirstOrDefaultAsync(o => o.Id == id && !o.IsDeleted);
        if (order == null) return null;
        if (order.Status == OrderStatus.Cancelled || order.Status == OrderStatus.Refunded)
            throw new InvalidOperationException($"Order already {order.Status}.");

        // Restore stock
        foreach (var item in order.Items)
        {
            var stock = await _db.StockItems.FirstOrDefaultAsync(s => s.ProductId == item.ProductId && s.WarehouseId == order.WarehouseId);
            if (stock != null) { stock.Quantity += item.Quantity; stock.UpdatedAt = DateTime.UtcNow; }

            _db.StockMovements.Add(new StockMovement
            {
                ProductId = item.ProductId,
                WarehouseId = order.WarehouseId,
                MovementType = MovementType.Return,
                Quantity = item.Quantity,
                UnitCost = 0,
                ReferenceNo = order.OrderNumber,
                Notes = $"Order {newStatus}",
                MovementDate = DateTime.UtcNow,
                UserId = order.CashierUserId
            });
        }

        // Reverse loyalty
        if (order.CustomerId.HasValue)
        {
            var customer = await _db.Customers.FirstOrDefaultAsync(c => c.Id == order.CustomerId.Value);
            if (customer != null)
            {
                customer.TotalSpent = Math.Max(0, customer.TotalSpent - order.TotalAmount);
                customer.LoyaltyPoints = Math.Max(0, customer.LoyaltyPoints - order.LoyaltyPointsEarned + order.LoyaltyPointsRedeemed);
                _db.LoyaltyTransactions.Add(new LoyaltyTransaction
                {
                    CustomerId = customer.Id,
                    TransactionType = LoyaltyTransactionType.Adjusted,
                    Points = -order.LoyaltyPointsEarned + order.LoyaltyPointsRedeemed,
                    ReferenceNo = order.OrderNumber,
                    Notes = $"Order {newStatus}"
                });
            }
        }

        order.Status = newStatus;
        order.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return await GetByIdAsync(order.Id);
    }

    public async Task<DailySummaryDto> GetDailySummaryAsync(DateTime date)
    {
        var start = date.Date;
        var end = start.AddDays(1);
        var orders = await _db.Orders
            .Where(o => !o.IsDeleted && o.Status == OrderStatus.Completed && o.OrderDate >= start && o.OrderDate < end)
            .AsNoTracking()
            .ToListAsync();

        return new DailySummaryDto
        {
            Date = start,
            OrderCount = orders.Count,
            GrossSales = orders.Sum(o => o.SubTotal),
            Discounts = orders.Sum(o => o.DiscountAmount),
            Tax = orders.Sum(o => o.TaxAmount),
            NetSales = orders.Sum(o => o.TotalAmount)
        };
    }
}
