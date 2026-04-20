using MorganSmartMart.Domain.Common;

namespace MorganSmartMart.Domain.Entities;

public class Shift : BaseEntity
{
    public int EmployeeId { get; set; }
    public Employee? Employee { get; set; }

    public string Name { get; set; } = string.Empty; // Morning, Evening, Night
    public DateTime ShiftDate { get; set; }
    public TimeSpan StartTime { get; set; }
    public TimeSpan EndTime { get; set; }
    public string? Notes { get; set; }
}
