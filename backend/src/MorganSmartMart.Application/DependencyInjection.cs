using FluentValidation;
using Microsoft.Extensions.DependencyInjection;
using MorganSmartMart.Application.Common.Mappings;
using MorganSmartMart.Application.Services;

namespace MorganSmartMart.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddAutoMapper(typeof(MappingProfile).Assembly);
        services.AddValidatorsFromAssembly(typeof(MappingProfile).Assembly);

        services.AddScoped<IBrandService, BrandService>();
        services.AddScoped<ICategoryService, CategoryService>();
        services.AddScoped<ISubcategoryService, SubcategoryService>();
        services.AddScoped<IProductService, ProductService>();
        services.AddScoped<IWarehouseService, WarehouseService>();
        services.AddScoped<IStockService, StockService>();
        services.AddScoped<ICustomerService, CustomerService>();
        services.AddScoped<IOrderService, OrderService>();
        services.AddScoped<IStaffService, StaffService>();
        services.AddScoped<IAnalyticsService, AnalyticsService>();
        services.AddScoped<IRiderService, RiderService>();
        services.AddScoped<IDeliveryService, DeliveryService>();

        return services;
    }
}
