using MorganSmartMart.Application.Common.Models;
using MorganSmartMart.Application.DTOs.Staff;

namespace MorganSmartMart.Application.Services;

public interface IStaffService
{
    // Employees
    Task<PagedResult<EmployeeDto>> GetEmployeesAsync(string? search = null, int? page = null, int? pageSize = null);
    Task<EmployeeDto?> GetEmployeeAsync(int id);
    Task<EmployeeDto> CreateEmployeeAsync(CreateEmployeeDto dto);
    Task<EmployeeDto?> UpdateEmployeeAsync(int id, UpdateEmployeeDto dto);
    Task<bool> DeleteEmployeeAsync(int id);

    // Shifts
    Task<PagedResult<ShiftDto>> GetShiftsAsync(int? employeeId = null, DateTime? fromDate = null, DateTime? toDate = null, int? page = null, int? pageSize = null);
    Task<ShiftDto> CreateShiftAsync(CreateShiftDto dto);
    Task<bool> DeleteShiftAsync(int id);

    // Attendance
    Task<PagedResult<AttendanceDto>> GetAttendanceAsync(int? employeeId = null, DateTime? fromDate = null, DateTime? toDate = null, int? page = null, int? pageSize = null);
    Task<AttendanceDto> CheckInAsync(CheckInDto dto);
    Task<AttendanceDto?> CheckOutAsync(int employeeId);
    Task<AttendanceDto> MarkAttendanceAsync(MarkAttendanceDto dto);
}
