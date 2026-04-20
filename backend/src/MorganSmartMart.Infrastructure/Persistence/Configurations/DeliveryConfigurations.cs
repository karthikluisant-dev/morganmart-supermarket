using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using MorganSmartMart.Domain.Entities;

namespace MorganSmartMart.Infrastructure.Persistence.Configurations;

public class RiderConfiguration : IEntityTypeConfiguration<Rider>
{
    public void Configure(EntityTypeBuilder<Rider> b)
    {
        b.ToTable("Riders");
        b.HasKey(x => x.Id);
        b.Property(x => x.FullName).IsRequired().HasMaxLength(150);
        b.Property(x => x.Phone).IsRequired().HasMaxLength(20);
        b.Property(x => x.Email).HasMaxLength(150);
        b.Property(x => x.UserId).HasMaxLength(450);
        b.Property(x => x.VehicleNumber).HasMaxLength(30);
        b.Property(x => x.VehicleType).HasConversion<int>();
        b.HasIndex(x => x.Phone).IsUnique();
        b.HasIndex(x => x.UserId);
    }
}

public class DeliveryConfiguration : IEntityTypeConfiguration<Delivery>
{
    public void Configure(EntityTypeBuilder<Delivery> b)
    {
        b.ToTable("Deliveries");
        b.HasKey(x => x.Id);
        b.Property(x => x.RecipientName).IsRequired().HasMaxLength(150);
        b.Property(x => x.Phone).IsRequired().HasMaxLength(20);
        b.Property(x => x.AddressLine).IsRequired().HasMaxLength(300);
        b.Property(x => x.City).HasMaxLength(100);
        b.Property(x => x.DeliveryNotes).HasMaxLength(500);
        b.Property(x => x.CancelReason).HasMaxLength(300);
        b.Property(x => x.Status).HasConversion<int>();

        b.HasOne(x => x.Order).WithMany().HasForeignKey(x => x.OrderId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne(x => x.Rider).WithMany().HasForeignKey(x => x.RiderId).OnDelete(DeleteBehavior.Restrict);

        b.HasIndex(x => x.OrderId).IsUnique();
        b.HasIndex(x => x.Status);
        b.HasIndex(x => x.RiderId);
    }
}

public class DeliveryStatusHistoryConfiguration : IEntityTypeConfiguration<DeliveryStatusHistory>
{
    public void Configure(EntityTypeBuilder<DeliveryStatusHistory> b)
    {
        b.ToTable("DeliveryStatusHistory");
        b.HasKey(x => x.Id);
        b.Property(x => x.FromStatus).HasConversion<int>();
        b.Property(x => x.ToStatus).HasConversion<int>();
        b.Property(x => x.ChangedByUserId).HasMaxLength(450);
        b.Property(x => x.Reason).HasMaxLength(300);

        b.HasOne(x => x.Delivery).WithMany(d => d.History)
            .HasForeignKey(x => x.DeliveryId).OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(x => x.DeliveryId);
    }
}