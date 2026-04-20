using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MorganSmartMart.Application.DTOs.Staff;
using MorganSmartMart.Application.Services;

namespace MorganSmartMart.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin,Manager")]
public class ShiftsController : ControllerBase
{
    private readonly IStaffService _service;
    public ShiftsController(IStaffService service) => _service = service;

    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] int? employeeId,
        [FromQuery] DateTime? fromDate,
        [FromQuery] DateTime? toDate,
        [FromQuery] int? page,
        [FromQuery] int? pageSize)
        => Ok(await _service.GetShiftsAsync(employeeId, fromDate, toDate, page, pageSize));

    [HttpPost]
    public async Task<IActionResult> Create(CreateShiftDto dto)
        => Ok(await _service.CreateShiftAsync(dto));

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
        => await _service.DeleteShiftAsync(id) ? NoContent() : NotFound();
}
