using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MorganSmartMart.Application.DTOs.Inventory;
using MorganSmartMart.Application.Services;

namespace MorganSmartMart.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class StockController : ControllerBase
{
    private readonly IStockService _service;
    public StockController(IStockService service) => _service = service;

    [HttpGet]
    public async Task<IActionResult> GetStock(
        [FromQuery] int? warehouseId,
        [FromQuery] bool lowStockOnly = false,
        [FromQuery] string? search = null,
        [FromQuery] int? page = null,
        [FromQuery] int? pageSize = null)
        => Ok(await _service.GetStockAsync(warehouseId, lowStockOnly, search, page, pageSize));

    [HttpGet("product/{productId:int}")]
    public async Task<IActionResult> GetByProduct(int productId)
        => Ok(await _service.GetStockByProductAsync(productId));

    [HttpGet("low-stock")]
    public async Task<IActionResult> GetLowStock(
        [FromQuery] int? warehouseId,
        [FromQuery] int? page = null,
        [FromQuery] int? pageSize = null)
        => Ok(await _service.GetStockAsync(warehouseId, true, null, page, pageSize));

    [HttpPut("levels")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> UpdateLevels(UpdateStockLevelsDto dto)
    {
        var updated = await _service.UpdateStockLevelsAsync(dto);
        return Ok(updated);
    }

    [HttpPost("movements")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> RecordMovement(CreateStockMovementDto dto)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)
                     ?? User.FindFirstValue(System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.Sub);
        var created = await _service.RecordMovementAsync(dto, userId);
        return Ok(created);
    }

    [HttpGet("movements")]
    public async Task<IActionResult> GetMovements(
        [FromQuery] int? productId,
        [FromQuery] int? warehouseId,
        [FromQuery] DateTime? fromDate,
        [FromQuery] DateTime? toDate,
        [FromQuery] int? page,
        [FromQuery] int? pageSize)
        => Ok(await _service.GetMovementsAsync(productId, warehouseId, fromDate, toDate, page, pageSize));

    [HttpGet("valuation")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> GetValuation()
        => Ok(await _service.GetValuationAsync());
}
