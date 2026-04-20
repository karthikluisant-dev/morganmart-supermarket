using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MorganSmartMart.Application.DTOs.Staff;
using MorganSmartMart.Application.Services;

namespace MorganSmartMart.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class AttendanceController : ControllerBase
{
    private readonly IStaffService _service;
    public AttendanceController(IStaffService service) => _service = service;

    [HttpGet]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> GetAll(
        [FromQuery] int? employeeId,
        [FromQuery] DateTime? fromDate,
        [FromQuery] DateTime? toDate,
        [FromQuery] int? page,
        [FromQuery] int? pageSize)
        => Ok(await _service.GetAttendanceAsync(employeeId, fromDate, toDate, page, pageSize));

    [HttpPost("check-in")]
    public async Task<IActionResult> CheckIn(CheckInDto dto)
    {
        try { return Ok(await _service.CheckInAsync(dto)); }
        catch (InvalidOperationException ex) { return BadRequest(new { message = ex.Message }); }
    }

    [HttpPost("check-out/{employeeId:int}")]
    public async Task<IActionResult> CheckOut(int employeeId)
    {
        try
        {
            var result = await _service.CheckOutAsync(employeeId);
            return result == null ? NotFound() : Ok(result);
        }
        catch (InvalidOperationException ex) { return BadRequest(new { message = ex.Message }); }
    }

    [HttpPost("mark")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> Mark(MarkAttendanceDto dto)
        => Ok(await _service.MarkAttendanceAsync(dto));
}
