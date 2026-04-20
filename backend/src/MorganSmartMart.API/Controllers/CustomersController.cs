using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MorganSmartMart.Application.DTOs.Customers;
using MorganSmartMart.Application.Services;

namespace MorganSmartMart.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class CustomersController : ControllerBase
{
    private readonly ICustomerService _service;
    public CustomersController(ICustomerService service) => _service = service;

    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] string? search,
        [FromQuery] int? page,
        [FromQuery] int? pageSize)
        => Ok(await _service.GetAllAsync(search, page, pageSize));

    [HttpGet("{id:int}")]
    public async Task<IActionResult> Get(int id)
    {
        var c = await _service.GetByIdAsync(id);
        return c == null ? NotFound() : Ok(c);
    }

    [HttpGet("by-phone/{phone}")]
    public async Task<IActionResult> GetByPhone(string phone)
    {
        var c = await _service.GetByPhoneAsync(phone);
        return c == null ? NotFound() : Ok(c);
    }

    [HttpPost]
    public async Task<IActionResult> Create(CreateCustomerDto dto)
    {
        var created = await _service.CreateAsync(dto);
        return CreatedAtAction(nameof(Get), new { id = created.Id }, created);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> Update(int id, UpdateCustomerDto dto)
    {
        var updated = await _service.UpdateAsync(id, dto);
        return updated == null ? NotFound() : Ok(updated);
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
        => await _service.DeleteAsync(id) ? NoContent() : NotFound();

    [HttpGet("{id:int}/loyalty")]
    public async Task<IActionResult> GetLoyalty(int id)
    {
        var data = await _service.GetLoyaltyAsync(id);
        return data == null ? NotFound() : Ok(data);
    }

    [HttpPost("{id:int}/loyalty/earn")]
    [Authorize(Roles = "Admin,Manager,Cashier")]
    public async Task<IActionResult> Earn(int id, LoyaltyActionDto dto)
    {
        var txn = await _service.EarnPointsAsync(id, dto);
        return txn == null ? NotFound() : Ok(txn);
    }

    [HttpPost("{id:int}/loyalty/redeem")]
    [Authorize(Roles = "Admin,Manager,Cashier")]
    public async Task<IActionResult> Redeem(int id, LoyaltyActionDto dto)
    {
        try
        {
            var txn = await _service.RedeemPointsAsync(id, dto);
            return txn == null ? NotFound() : Ok(txn);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}
