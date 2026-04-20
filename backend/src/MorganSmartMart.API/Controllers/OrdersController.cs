using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MorganSmartMart.Application.DTOs.Orders;
using MorganSmartMart.Application.Services;
using MorganSmartMart.Domain.Enums;

namespace MorganSmartMart.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class OrdersController : ControllerBase
{
    private readonly IOrderService _service;
    public OrdersController(IOrderService service) => _service = service;

    [HttpPost]
    public async Task<IActionResult> Create(CreateOrderDto dto)
    {
        try
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)
                         ?? User.FindFirstValue(System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.Sub);
            var order = await _service.CreateOrderAsync(dto, userId);
            return CreatedAtAction(nameof(Get), new { id = order.Id }, order);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] DateTime? fromDate,
        [FromQuery] DateTime? toDate,
        [FromQuery] int? customerId,
        [FromQuery] OrderStatus? status,
        [FromQuery] string? search,
        [FromQuery] int? page,
        [FromQuery] int? pageSize)
        => Ok(await _service.GetAllAsync(fromDate, toDate, customerId, status, search, page, pageSize));

    [HttpGet("{id:int}")]
    public async Task<IActionResult> Get(int id)
    {
        var o = await _service.GetByIdAsync(id);
        return o == null ? NotFound() : Ok(o);
    }

    [HttpGet("{id:int}/receipt")]
    public async Task<IActionResult> Receipt(int id)
    {
        var o = await _service.GetByIdAsync(id);
        return o == null ? NotFound() : Ok(o);
    }

    [HttpPost("{id:int}/cancel")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> Cancel(int id)
    {
        try
        {
            var o = await _service.CancelAsync(id);
            return o == null ? NotFound() : Ok(o);
        }
        catch (InvalidOperationException ex) { return BadRequest(new { message = ex.Message }); }
    }

    [HttpPost("{id:int}/refund")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> Refund(int id)
    {
        try
        {
            var o = await _service.RefundAsync(id);
            return o == null ? NotFound() : Ok(o);
        }
        catch (InvalidOperationException ex) { return BadRequest(new { message = ex.Message }); }
    }

    [HttpGet("daily-summary")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> DailySummary([FromQuery] DateTime? date)
        => Ok(await _service.GetDailySummaryAsync(date ?? DateTime.UtcNow.Date));
}
