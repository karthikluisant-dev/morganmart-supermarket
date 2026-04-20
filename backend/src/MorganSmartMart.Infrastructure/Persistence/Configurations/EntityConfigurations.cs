using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using MorganSmartMart.Domain.Entities;

namespace MorganSmartMart.Infrastructure.Persistence.Configurations;

public class BrandConfiguration : IEntityTypeConfiguration<Brand>
{
    public void Configure(EntityTypeBuilder<Brand> b)
    {
        b.ToTable("Brands");
        b.HasKey(x => x.Id);
        b.Property(x => x.Name).IsRequired().HasMaxLength(100);
        b.Property(x => x.Description).HasMaxLength(500);
        b.Property(x => x.LogoUrl).HasMaxLength(500);
        b.HasIndex(x => x.Name).IsUnique();
    }
}

public class CategoryConfiguration : IEntityTypeConfiguration<Category>
{
    public void Configure(EntityTypeBuilder<Category> b)
    {
        b.ToTable("Categories");
        b.HasKey(x => x.Id);
        b.Property(x => x.Name).IsRequired().HasMaxLength(100);
        b.Property(x => x.Description).HasMaxLength(500);
        b.Property(x => x.ImageUrl).HasMaxLength(500);
        b.HasIndex(x => x.Name).IsUnique();
    }
}

public class SubcategoryConfiguration : IEntityTypeConfiguration<Subcategory>
{
    public void Configure(EntityTypeBuilder<Subcategory> b)
    {
        b.ToTable("Subcategories");
        b.HasKey(x => x.Id);
        b.Property(x => x.Name).IsRequired().HasMaxLength(100);
        b.Property(x => x.Description).HasMaxLength(500);
        b.HasOne(x => x.Category)
            .WithMany(c => c.Subcategories)
            .HasForeignKey(x => x.CategoryId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public class ProductConfiguration : IEntityTypeConfiguration<Product>
{
    public void Configure(EntityTypeBuilder<Product> b)
    {
        b.ToTable("Products");
        b.HasKey(x => x.Id);
        b.Property(x => x.SKU).IsRequired().HasMaxLength(50);
        b.Property(x => x.Name).IsRequired().HasMaxLength(200);
        b.Property(x => x.Description).HasMaxLength(1000);
        b.Property(x => x.Barcode).HasMaxLength(50);
        b.Property(x => x.ImageUrl).HasMaxLength(500);
        b.Property(x => x.Unit).HasMaxLength(20);
        b.Property(x => x.MRP).HasColumnType("decimal(18,2)");
        b.Property(x => x.SellingPrice).HasColumnType("decimal(18,2)");
        b.Property(x => x.CostPrice).HasColumnType("decimal(18,2)");
        b.Property(x => x.TaxPercent).HasColumnType("decimal(5,2)");
        b.HasIndex(x => x.SKU).IsUnique();
        b.HasIndex(x => x.Barcode);
        b.HasOne(x => x.Brand).WithMany(br => br.Products).HasForeignKey(x => x.BrandId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne(x => x.Subcategory).WithMany(s => s.Products).HasForeignKey(x => x.SubcategoryId).OnDelete(DeleteBehavior.Restrict);
    }
}
