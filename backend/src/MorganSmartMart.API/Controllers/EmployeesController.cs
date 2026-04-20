using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MorganSmartMart.Application.DTOs.Staff;
using MorganSmartMart.Application.Services;

namespace MorganSmartMart.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin,Manager")]
public class EmployeesController : ControllerBase
{
    private readonly IStaffService _service;
    public EmployeesController(IStaffService service) => _service = service;

    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] string? search,
        [FromQuery] int? page,
        [FromQuery] int? pageSize)
        => Ok(await _service.GetEmployeesAsync(search, page, pageSize));

    [HttpGet("{id:int}")]
    public async Task<IActionResult> Get(int id)
    {
        var e = await _service.GetEmployeeAsync(id);
        return e == null ? NotFound() : Ok(e);
    }

    [HttpPost]
    public async Task<IActionResult> Create(CreateEmployeeDto dto)
    {
        var created = await _service.CreateEmployeeAsync(dto);
        return CreatedAtAction(nameof(Get), new { id = created.Id }, created);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, UpdateEmployeeDto dto)
    {
        var updated = await _service.UpdateEmployeeAsync(id, dto);
        return updated == null ? NotFound() : Ok(updated);
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
        => await _service.DeleteEmployeeAsync(id) ? NoContent() : NotFound();
}
