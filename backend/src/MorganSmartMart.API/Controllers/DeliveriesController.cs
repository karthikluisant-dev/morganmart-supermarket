using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MorganSmartMart.Application.DTOs.Delivery;
using MorganSmartMart.Application.Services;
using MorganSmartMart.Domain.Enums;

namespace MorganSmartMart.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class DeliveriesController : ControllerBase
{
    private readonly IDeliveryService _service;
    private readonly IRiderService _riderService;
    public DeliveriesController(IDeliveryService service, IRiderService riderService)
    {
        _service = service;
        _riderService = riderService;
    }

    // ── Reads ──────────────────────────────────────────────────────────────

    [HttpGet]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> GetAll(
        [FromQuery] DeliveryStatus? status,
        [FromQuery] int? riderId,
        [FromQuery] string? search,
        [FromQuery] int? page,
        [FromQuery] int? pageSize)
        => Ok(await _service.GetAllAsync(status, riderId, search, page, pageSize));

    [HttpGet("{id:int}")]
    public async Task<IActionResult> Get(int id)
    {
        var d = await _service.GetByIdAsync(id);
        return d == null ? NotFound() : Ok(d);
    }

    [HttpGet("by-order/{orderId:int}")]
    public async Task<IActionResult> GetByOrder(int orderId)
    {
        var d = await _service.GetByOrderIdAsync(orderId);
        return d == null ? NotFound() : Ok(d);
    }

    [HttpGet("for-rider/{riderId:int}")]
    [Authorize(Roles = "Admin,Manager,Rider")]
    public async Task<IActionResult> GetForRider(int riderId, [FromQuery] bool activeOnly = true)
        => Ok(await _service.GetForRiderAsync(riderId, activeOnly));

    // Rider-scoped list — the rider hits /mine so the FE doesn't need to track
    // their own RiderId. Resolves the Rider row from the JWT sub claim.
    [HttpGet("mine")]
    [Authorize(Roles = "Rider")]
    public async Task<IActionResult> GetMine([FromQuery] bool activeOnly = true)
    {
        var rider = await GetCurrentRiderAsync();
        if (rider == null) return NotFound(new { message = "No rider profile linked to this account." });
        return Ok(await _service.GetForRiderAsync(rider.Id, activeOnly));
    }

    [HttpGet("for-customer/{customerId:int}")]
    public async Task<IActionResult> GetForCustomer(int customerId, [FromQuery] bool activeOnly = false)
        => Ok(await _service.GetForCustomerAsync(customerId, activeOnly));

    // ── Admin / Manager transitions ────────────────────────────────────────

    [HttpPost("{id:int}/received")]
    [Authorize(Roles = "Admin,Manager")]
    public Task<IActionResult> MarkReceived(int id) => Guarded(() => _service.MarkReceivedAsync(id, UserId));

    [HttpPost("{id:int}/confirmed")]
    [Authorize(Roles = "Admin,Manager")]
    public Task<IActionResult> MarkConfirmed(int id) => Guarded(() => _service.MarkConfirmedAsync(id, UserId));

    [HttpPost("{id:int}/assign")]
    [Authorize(Roles = "Admin,Manager")]
    public Task<IActionResult> Assign(int id, AssignRiderDto dto) =>
        Guarded(() => _service.AssignRiderAsync(id, dto.RiderId, UserId));

    [HttpPost("{id:int}/complete")]
    [Authorize(Roles = "Admin,Manager")]
    public Task<IActionResult> Complete(int id) => Guarded(() => _service.CompleteAsync(id, UserId));

    [HttpPost("{id:int}/cancel")]
    [Authorize(Roles = "Admin,Manager")]
    public Task<IActionResult> Cancel(int id, CancelDeliveryDto dto) =>
        Guarded(() => _service.CancelAsync(id, dto.Reason, UserId));

    // ── Rider transitions ──────────────────────────────────────────────────

    [HttpPost("{id:int}/accept")]
    [Authorize(Roles = "Rider")]
    public async Task<IActionResult> Accept(int id)
    {
        var rider = await GetCurrentRiderAsync();
        if (rider == null) return NotFound(new { message = "No rider profile linked to this account." });
        return await Guarded(() => _service.AcceptAssignmentAsync(id, rider.Id, UserId));
    }

    [HttpPost("{id:int}/reject")]
    [Authorize(Roles = "Rider")]
    public async Task<IActionResult> Reject(int id, CancelDeliveryDto dto)
    {
        var rider = await GetCurrentRiderAsync();
        if (rider == null) return NotFound(new { message = "No rider profile linked to this account." });
        return await Guarded(() => _service.RejectAssignmentAsync(id, rider.Id, dto.Reason, UserId));
    }

    [HttpPost("{id:int}/out-for-delivery")]
    [Authorize(Roles = "Rider")]
    public async Task<IActionResult> StartDelivery(int id)
    {
        var rider = await GetCurrentRiderAsync();
        if (rider == null) return NotFound(new { message = "No rider profile linked to this account." });
        return await Guarded(() => _service.StartDeliveryAsync(id, rider.Id, UserId));
    }

    [HttpPost("{id:int}/delivered")]
    [Authorize(Roles = "Rider")]
    public async Task<IActionResult> MarkDelivered(int id)
    {
        var rider = await GetCurrentRiderAsync();
        if (rider == null) return NotFound(new { message = "No rider profile linked to this account." });
        return await Guarded(() => _service.MarkDeliveredAsync(id, rider.Id, UserId));
    }

    // ── Helpers ────────────────────────────────────────────────────────────

    private string? UserId => User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");

    private Task<RiderDto?> GetCurrentRiderAsync()
    {
        var userId = UserId;
        return string.IsNullOrEmpty(userId) ? Task.FromResult<RiderDto?>(null) : _riderService.GetByUserIdAsync(userId);
    }

    // Wraps transition calls so InvalidOperationException → 400 with message,
    // and null → 404. Keeps each endpoint a one-liner.
    private static async Task<IActionResult> Guarded(Func<Task<DeliveryDto?>> op)
    {
        try
        {
            var result = await op();
            return result == null
                ? (IActionResult)new NotFoundObjectResult(new { message = "Delivery not found." })
                : new OkObjectResult(result);
        }
        catch (InvalidOperationException ex)
        {
            return new BadRequestObjectResult(new { message = ex.Message });
        }
    }
}
