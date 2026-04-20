using AutoMapper;
using Microsoft.EntityFrameworkCore;
using MorganSmartMart.Application.Common.Interfaces;
using MorganSmartMart.Application.Common.Models;
using MorganSmartMart.Application.DTOs.Staff;
using MorganSmartMart.Domain.Entities;
using MorganSmartMart.Domain.Enums;

namespace MorganSmartMart.Application.Services;

public class StaffService : IStaffService
{
    private readonly IApplicationDbContext _db;
    private readonly IMapper _mapper;

    public StaffService(IApplicationDbContext db, IMapper mapper)
    {
        _db = db;
        _mapper = mapper;
    }

    // ---------- Employees ----------
    public async Task<PagedResult<EmployeeDto>> GetEmployeesAsync(string? search = null, int? page = null, int? pageSize = null)
    {
        var query = _db.Employees.Where(e => !e.IsDeleted).AsNoTracking();
        if (!string.IsNullOrWhiteSpace(search))
            query = query.Where(e => e.FullName.Contains(search) || e.Phone.Contains(search) || e.EmployeeCode.Contains(search));

        var total = await query.CountAsync();
        var ordered = query.OrderByDescending(e => e.CreatedAt);

        List<Employee> list;
        if (page.HasValue && pageSize.HasValue && pageSize.Value > 0)
            list = await ordered.Skip((page.Value - 1) * pageSize.Value).Take(pageSize.Value).ToListAsync();
        else
            list = await ordered.ToListAsync();

        return new PagedResult<EmployeeDto>
        {
            Items = _mapper.Map<IEnumerable<EmployeeDto>>(list),
            Total = total,
            Page = page ?? 1,
            PageSize = pageSize.HasValue && pageSize.Value > 0 ? pageSize.Value : total,
            TotalPages = pageSize.HasValue && pageSize.Value > 0 ? (int)Math.Ceiling(total / (double)pageSize.Value) : 1
        };
    }

    public async Task<EmployeeDto?> GetEmployeeAsync(int id)
    {
        var e = await _db.Employees.FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);
        return e == null ? null : _mapper.Map<EmployeeDto>(e);
    }

    public async Task<EmployeeDto> CreateEmployeeAsync(CreateEmployeeDto dto)
    {
        var e = _mapper.Map<Employee>(dto);
        e.EmployeeCode = $"EMP{DateTime.UtcNow:yyMMddHHmmss}";
        _db.Employees.Add(e);
        await _db.SaveChangesAsync();
        return _mapper.Map<EmployeeDto>(e);
    }

    public async Task<EmployeeDto?> UpdateEmployeeAsync(int id, UpdateEmployeeDto dto)
    {
        var e = await _db.Employees.FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);
        if (e == null) return null;
        _mapper.Map(dto, e);
        e.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return _mapper.Map<EmployeeDto>(e);
    }

    public async Task<bool> DeleteEmployeeAsync(int id)
    {
        var e = await _db.Employees.FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);
        if (e == null) return false;
        e.IsDeleted = true;
        e.IsActive = false;
        e.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return true;
    }

    // ---------- Shifts ----------
    public async Task<PagedResult<ShiftDto>> GetShiftsAsync(int? employeeId = null, DateTime? fromDate = null, DateTime? toDate = null, int? page = null, int? pageSize = null)
    {
        var query = _db.Shifts.Include(s => s.Employee).Where(s => !s.IsDeleted).AsNoTracking();
        if (employeeId.HasValue) query = query.Where(s => s.EmployeeId == employeeId.Value);
        if (fromDate.HasValue) query = query.Where(s => s.ShiftDate >= fromDate.Value);
        if (toDate.HasValue) query = query.Where(s => s.ShiftDate <= toDate.Value);

        var total = await query.CountAsync();
        var ordered = query.OrderByDescending(s => s.ShiftDate);

        List<Shift> list;
        if (page.HasValue && pageSize.HasValue && pageSize.Value > 0)
            list = await ordered.Skip((page.Value - 1) * pageSize.Value).Take(pageSize.Value).ToListAsync();
        else
            list = await ordered.ToListAsync();

        return new PagedResult<ShiftDto>
        {
            Items = _mapper.Map<IEnumerable<ShiftDto>>(list),
            Total = total,
            Page = page ?? 1,
            PageSize = pageSize.HasValue && pageSize.Value > 0 ? pageSize.Value : total,
            TotalPages = pageSize.HasValue && pageSize.Value > 0 ? (int)Math.Ceiling(total / (double)pageSize.Value) : 1
        };
    }

    public async Task<ShiftDto> CreateShiftAsync(CreateShiftDto dto)
    {
        var s = _mapper.Map<Shift>(dto);
        _db.Shifts.Add(s);
        await _db.SaveChangesAsync();
        var saved = await _db.Shifts.Include(x => x.Employee).FirstAsync(x => x.Id == s.Id);
        return _mapper.Map<ShiftDto>(saved);
    }

    public async Task<bool> DeleteShiftAsync(int id)
    {
        var s = await _db.Shifts.FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);
        if (s == null) return false;
        s.IsDeleted = true;
        s.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return true;
    }

    // ---------- Attendance ----------
    public async Task<PagedResult<AttendanceDto>> GetAttendanceAsync(int? employeeId = null, DateTime? fromDate = null, DateTime? toDate = null, int? page = null, int? pageSize = null)
    {
        var query = _db.Attendances.Include(a => a.Employee).Where(a => !a.IsDeleted).AsNoTracking();
        if (employeeId.HasValue) query = query.Where(a => a.EmployeeId == employeeId.Value);
        if (fromDate.HasValue) query = query.Where(a => a.AttendanceDate >= fromDate.Value.Date);
        if (toDate.HasValue) query = query.Where(a => a.AttendanceDate <= toDate.Value.Date);

        var total = await query.CountAsync();
        var ordered = query.OrderByDescending(a => a.AttendanceDate);

        List<Attendance> list;
        if (page.HasValue && pageSize.HasValue && pageSize.Value > 0)
            list = await ordered.Skip((page.Value - 1) * pageSize.Value).Take(pageSize.Value).ToListAsync();
        else
            list = await ordered.ToListAsync();

        return new PagedResult<AttendanceDto>
        {
            Items = _mapper.Map<IEnumerable<AttendanceDto>>(list),
            Total = total,
            Page = page ?? 1,
            PageSize = pageSize.HasValue && pageSize.Value > 0 ? pageSize.Value : total,
            TotalPages = pageSize.HasValue && pageSize.Value > 0 ? (int)Math.Ceiling(total / (double)pageSize.Value) : 1
        };
    }

    public async Task<AttendanceDto> CheckInAsync(CheckInDto dto)
    {
        var today = DateTime.UtcNow.Date;
        var existing = await _db.Attendances
            .FirstOrDefaultAsync(a => a.EmployeeId == dto.EmployeeId && a.AttendanceDate == today && !a.IsDeleted);

        if (existing != null && existing.CheckIn != null)
            throw new InvalidOperationException("Already checked in for today.");

        if (existing == null)
        {
            existing = new Attendance
            {
                EmployeeId = dto.EmployeeId,
                AttendanceDate = today,
                CheckIn = DateTime.UtcNow,
                Status = AttendanceStatus.Present,
                Notes = dto.Notes
            };
            _db.Attendances.Add(existing);
        }
        else
        {
            existing.CheckIn = DateTime.UtcNow;
            existing.Status = AttendanceStatus.Present;
            existing.Notes = dto.Notes;
        }

        await _db.SaveChangesAsync();
        var saved = await _db.Attendances.Include(a => a.Employee).FirstAsync(a => a.Id == existing.Id);
        return _mapper.Map<AttendanceDto>(saved);
    }

    public async Task<AttendanceDto?> CheckOutAsync(int employeeId)
    {
        var today = DateTime.UtcNow.Date;
        var record = await _db.Attendances
            .FirstOrDefaultAsync(a => a.EmployeeId == employeeId && a.AttendanceDate == today && !a.IsDeleted);

        if (record == null || record.CheckIn == null)
            throw new InvalidOperationException("No check-in found for today.");

        record.CheckOut = DateTime.UtcNow;
        record.WorkingHours = (decimal)(record.CheckOut.Value - record.CheckIn.Value).TotalHours;
        record.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        var saved = await _db.Attendances.Include(a => a.Employee).FirstAsync(a => a.Id == record.Id);
        return _mapper.Map<AttendanceDto>(saved);
    }

    public async Task<AttendanceDto> MarkAttendanceAsync(MarkAttendanceDto dto)
    {
        var date = dto.AttendanceDate.Date;
        var existing = await _db.Attendances
            .FirstOrDefaultAsync(a => a.EmployeeId == dto.EmployeeId && a.AttendanceDate == date && !a.IsDeleted);

        if (existing == null)
        {
            existing = new Attendance
            {
                EmployeeId = dto.EmployeeId,
                AttendanceDate = date,
                Status = dto.Status,
                Notes = dto.Notes
            };
            _db.Attendances.Add(existing);
        }
        else
        {
            existing.Status = dto.Status;
            existing.Notes = dto.Notes;
            existing.UpdatedAt = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync();
        var saved = await _db.Attendances.Include(a => a.Employee).FirstAsync(a => a.Id == existing.Id);
        return _mapper.Map<AttendanceDto>(saved);
    }
}
