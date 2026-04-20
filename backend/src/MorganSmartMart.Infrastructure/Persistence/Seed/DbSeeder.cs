using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using MorganSmartMart.Domain.Entities;
using MorganSmartMart.Infrastructure.Identity;

namespace MorganSmartMart.Infrastructure.Persistence.Seed;

public static class DbSeeder
{
    public static async Task SeedAsync(ApplicationDbContext db, UserManager<ApplicationUser> userManager, RoleManager<IdentityRole> roleManager)
    {
        await db.Database.MigrateAsync();

        string[] roles = { "Admin", "Manager", "Cashier", "Customer", "Rider" };
        foreach (var r in roles)
            if (!await roleManager.RoleExistsAsync(r))
                await roleManager.CreateAsync(new IdentityRole(r));

        // Default admin
        var adminEmail = "admin@morganmart.com";
        if (await userManager.FindByEmailAsync(adminEmail) == null)
        {
            var admin = new ApplicationUser { UserName = adminEmail, Email = adminEmail, FullName = "Administrator", EmailConfirmed = true };
            var result = await userManager.CreateAsync(admin, "Admin@123");
            if (result.Succeeded) await userManager.AddToRoleAsync(admin, "Admin");
        }

        if (!await db.Brands.AnyAsync())
        {
            db.Brands.AddRange(
                new Brand { Name = "Nestle" },
                new Brand { Name = "Britannia" },
                new Brand { Name = "Amul" });
        }

        if (!await db.Categories.AnyAsync())
        {
            var groceries = new Category { Name = "Groceries" };
            var beverages = new Category { Name = "Beverages" };
            var dairy = new Category { Name = "Dairy" };
            db.Categories.AddRange(groceries, beverages, dairy);
            await db.SaveChangesAsync();

            db.Subcategories.AddRange(
                new Subcategory { Name = "Snacks", CategoryId = groceries.Id },
                new Subcategory { Name = "Soft Drinks", CategoryId = beverages.Id },
                new Subcategory { Name = "Milk", CategoryId = dairy.Id });
        }

        if (!await db.Warehouses.AnyAsync())
        {
            db.Warehouses.Add(new Warehouse { Name = "Main Warehouse", Location = "Store HQ" });
        }

        await db.SaveChangesAsync();
    }
}
