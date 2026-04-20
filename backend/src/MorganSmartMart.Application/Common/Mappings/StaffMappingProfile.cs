using AutoMapper;
using MorganSmartMart.Application.DTOs.Staff;
using MorganSmartMart.Domain.Entities;

namespace MorganSmartMart.Application.Common.Mappings;

public class StaffMappingProfile : Profile
{
    public StaffMappingProfile()
    {
        CreateMap<Employee, EmployeeDto>();
        CreateMap<CreateEmployeeDto, Employee>();
        CreateMap<UpdateEmployeeDto, Employee>();

        CreateMap<Shift, ShiftDto>()
            .ForMember(d => d.EmployeeName, o => o.MapFrom(s => s.Employee != null ? s.Employee.FullName : null));
        CreateMap<CreateShiftDto, Shift>();

        CreateMap<Attendance, AttendanceDto>()
            .ForMember(d => d.EmployeeName, o => o.MapFrom(s => s.Employee != null ? s.Employee.FullName : null));
    }
}
