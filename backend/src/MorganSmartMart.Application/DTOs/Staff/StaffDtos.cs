using MorganSmartMart.Domain.Enums;

namespace MorganSmartMart.Application.DTOs.Staff;

public class EmployeeDto
{
    public int Id { get; set; }
    public string EmployeeCode { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string? Email { get; set; }
    public DateTime? DateOfBirth { get; set; }
    public string? Gender { get; set; }
    public string? Address { get; set; }
    public string Designation { get; set; } = string.Empty;
    public string Department { get; set; } = string.Empty;
    public EmploymentType EmploymentType { get; set; }
    public DateTime JoiningDate { get; set; }
    public DateTime? LeavingDate { get; set; }
    public decimal BasicSalary { get; set; }
    public decimal Allowances { get; set; }
    public string? UserId { get; set; }
    public bool IsActive { get; set; }
}

public class CreateEmployeeDto
{
    public string FullName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string? Email { get; set; }
    public DateTime? DateOfBirth { get; set; }
    public string? Gender { get; set; }
    public string? Address { get; set; }
    public string Designation { get; set; } = string.Empty;
    public string Department { get; set; } = string.Empty;
    public EmploymentType EmploymentType { get; set; } = EmploymentType.FullTime;
    public DateTime JoiningDate { get; set; } = DateTime.UtcNow;
    public decimal BasicSalary { get; set; }
    public decimal Allowances { get; set; }
    public string? UserId { get; set; }
}

public class UpdateEmployeeDto : CreateEmployeeDto
{
    public DateTime? LeavingDate { get; set; }
    public bool IsActive { get; set; } = true;
}

public class ShiftDto
{
    public int Id { get; set; }
    public int EmployeeId { get; set; }
    public string? EmployeeName { get; set; }
    public string Name { get; set; } = string.Empty;
    public DateTime ShiftDate { get; set; }
    public TimeSpan StartTime { get; set; }
    public TimeSpan EndTime { get; set; }
    public string? Notes { get; set; }
}

public class CreateShiftDto
{
    public int EmployeeId { get; set; }
    public string Name { get; set; } = string.Empty;
    public DateTime ShiftDate { get; set; }
    public TimeSpan StartTime { get; set; }
    public TimeSpan EndTime { get; set; }
    public string? Notes { get; set; }
}

public class AttendanceDto
{
    public int Id { get; set; }
    public int EmployeeId { get; set; }
    public string? EmployeeName { get; set; }
    public DateTime AttendanceDate { get; set; }
    public DateTime? CheckIn { get; set; }
    public DateTime? CheckOut { get; set; }
    public decimal WorkingHours { get; set; }
    public AttendanceStatus Status { get; set; }
    public string? Notes { get; set; }
}

public class CheckInDto
{
    public int EmployeeId { get; set; }
    public string? Notes { get; set; }
}

public class MarkAttendanceDto
{
    public int EmployeeId { get; set; }
    public DateTime AttendanceDate { get; set; }
    public AttendanceStatus Status { get; set; }
    public string? Notes { get; set; }
}
