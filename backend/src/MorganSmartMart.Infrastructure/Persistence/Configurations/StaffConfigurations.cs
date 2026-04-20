using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using MorganSmartMart.Domain.Entities;

namespace MorganSmartMart.Infrastructure.Persistence.Configurations;

public class EmployeeConfiguration : IEntityTypeConfiguration<Employee>
{
    public void Configure(EntityTypeBuilder<Employee> b)
    {
        b.ToTable("Employees");
        b.HasKey(x => x.Id);
        b.Property(x => x.EmployeeCode).IsRequired().HasMaxLength(30);
        b.Property(x => x.FullName).IsRequired().HasMaxLength(150);
        b.Property(x => x.Phone).IsRequired().HasMaxLength(20);
        b.Property(x => x.Email).HasMaxLength(150);
        b.Property(x => x.Gender).HasMaxLength(20);
        b.Property(x => x.Address).HasMaxLength(300);
        b.Property(x => x.Designation).IsRequired().HasMaxLength(100);
        b.Property(x => x.Department).IsRequired().HasMaxLength(100);
        b.Property(x => x.UserId).HasMaxLength(450);
        b.Property(x => x.BasicSalary).HasColumnType("decimal(18,2)");
        b.Property(x => x.Allowances).HasColumnType("decimal(18,2)");
        b.Property(x => x.EmploymentType).HasConversion<int>();
        b.HasIndex(x => x.EmployeeCode).IsUnique();
        b.HasIndex(x => x.Phone);
    }
}

public class ShiftConfiguration : IEntityTypeConfiguration<Shift>
{
    public void Configure(EntityTypeBuilder<Shift> b)
    {
        b.ToTable("Shifts");
        b.HasKey(x => x.Id);
        b.Property(x => x.Name).IsRequired().HasMaxLength(50);
        b.Property(x => x.Notes).HasMaxLength(500);
        b.HasOne(x => x.Employee).WithMany(e => e.Shifts)
            .HasForeignKey(x => x.EmployeeId).OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(x => x.ShiftDate);
    }
}

public class AttendanceConfiguration : IEntityTypeConfiguration<Attendance>
{
    public void Configure(EntityTypeBuilder<Attendance> b)
    {
        b.ToTable("Attendances");
        b.HasKey(x => x.Id);
        b.Property(x => x.WorkingHours).HasColumnType("decimal(5,2)");
        b.Property(x => x.Status).HasConversion<int>();
        b.Property(x => x.Notes).HasMaxLength(500);
        b.HasOne(x => x.Employee).WithMany(e => e.Attendances)
            .HasForeignKey(x => x.EmployeeId).OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(x => new { x.EmployeeId, x.AttendanceDate }).IsUnique();
    }
}
