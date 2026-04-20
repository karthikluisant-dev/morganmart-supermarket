using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using MorganSmartMart.Application.DTOs.Delivery;
using MorganSmartMart.Application.Services;
using MorganSmartMart.Infrastructure.Identity;

namespace MorganSmartMart.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin,Manager")]
public class RidersController : ControllerBase
{
    private const string RiderRole = "Rider";

    private readonly IRiderService _service;
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly RoleManager<IdentityRole> _roleManager;

    public RidersController(IRiderService service, UserManager<ApplicationUser> userManager, RoleManager<IdentityRole> roleManager)
    {
        _service = service;
        _userManager = userManager;
        _roleManager = roleManager;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] string? search,
        [FromQuery] bool? availableOnly,
        [FromQuery] int? page,
        [FromQuery] int? pageSize)
        => Ok(await _service.GetAllAsync(search, availableOnly, page, pageSize));

    [HttpGet("{id:int}")]
    public async Task<IActionResult> Get(int id)
    {
        var r = await _service.GetByIdAsync(id);
        return r == null ? NotFound() : Ok(r);
    }

    // Creating a rider optionally provisions an Identity account so the rider
    // can sign in at /rider/login. If Email+Password are supplied we create
    // the user and stamp the rider row with UserId; if not, the rider is a
    // "directory-only" record until login is later enabled.
    [HttpPost]
    public async Task<IActionResult> Create(CreateRiderDto dto)
    {
        string? identityUserId = null;

        if (!string.IsNullOrWhiteSpace(dto.Email) && !string.IsNullOrWhiteSpace(dto.Password))
        {
            if (!await _roleManager.RoleExistsAsync(RiderRole))
                await _roleManager.CreateAsync(new IdentityRole(RiderRole));

            var existing = await _userManager.FindByEmailAsync(dto.Email);
            if (existing != null)
                return BadRequest(new { message = "A user with that email already exists." });

            var user = new ApplicationUser
            {
                UserName = dto.Email,
                Email = dto.Email,
                FullName = dto.FullName,
                PhoneNumber = dto.Phone,
                EmailConfirmed = true
            };
            var result = await _userManager.CreateAsync(user, dto.Password);
            if (!result.Succeeded) return BadRequest(result.Errors);

            await _userManager.AddToRoleAsync(user, RiderRole);
            identityUserId = user.Id;
        }

        var created = await _service.CreateAsync(dto, identityUserId);
        return CreatedAtAction(nameof(Get), new { id = created.Id }, created);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, UpdateRiderDto dto)
    {
        var updated = await _service.UpdateAsync(id, dto);
        return updated == null ? NotFound() : Ok(updated);
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
        => await _service.DeleteAsync(id) ? NoContent() : NotFound();

    [HttpPost("{id:int}/availability")]
    [Authorize(Roles = "Admin,Manager,Rider")]
    public async Task<IActionResult> SetAvailability(int id, [FromQuery] bool available)
    {
        var r = await _service.SetAvailabilityAsync(id, available);
        return r == null ? NotFound() : Ok(r);
    }
}
