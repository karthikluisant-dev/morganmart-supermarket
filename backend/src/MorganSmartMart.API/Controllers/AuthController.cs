using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using MorganSmartMart.Application.Common.Interfaces;
using MorganSmartMart.Application.DTOs.Auth;
using MorganSmartMart.Application.Services;
using MorganSmartMart.Infrastructure.Identity;

namespace MorganSmartMart.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly RoleManager<IdentityRole> _roleManager;
    private readonly IJwtTokenService _jwt;
    private readonly ICustomerService _customers;

    public AuthController(UserManager<ApplicationUser> userManager, RoleManager<IdentityRole> roleManager, IJwtTokenService jwt, ICustomerService customers)
    {
        _userManager = userManager;
        _roleManager = roleManager;
        _jwt = jwt;
        _customers = customers;
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register(RegisterDto dto)
    {
        // Public self-registration is always a Customer. Staff accounts (Admin / Manager / Cashier)
        // are provisioned out-of-band — never trust a role from an unauthenticated client.
        const string customerRole = "Customer";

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

        if (!await _roleManager.RoleExistsAsync(customerRole))
            await _roleManager.CreateAsync(new IdentityRole(customerRole));
        await _userManager.AddToRoleAsync(user, customerRole);

        return Ok(new { message = "User registered" });
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginDto dto)
    {
        var user = await _userManager.FindByEmailAsync(dto.Email);
        if (user == null || !await _userManager.CheckPasswordAsync(user, dto.Password))
            return Unauthorized(new { message = "Invalid credentials" });

        return Ok(await BuildAuthResponseAsync(user));
    }

    [HttpPost("refresh")]
    public async Task<IActionResult> Refresh(RefreshTokenRequestDto dto)
    {
        var userId = _jwt.ValidateRefreshToken(dto.RefreshToken);
        if (userId == null)
            return Unauthorized(new { message = "Invalid or expired refresh token" });

        var user = await _userManager.FindByIdAsync(userId);
        if (user == null || !user.IsActive)
            return Unauthorized(new { message = "Account no longer active" });

        return Ok(await BuildAuthResponseAsync(user));
    }

    private async Task<AuthResponseDto> BuildAuthResponseAsync(ApplicationUser user)
    {
        var roles = await _userManager.GetRolesAsync(user);
        var customer = await _customers.GetByEmailAsync(user.Email ?? string.Empty);
        return new AuthResponseDto
        {
            Token = _jwt.GenerateToken(user.Id, user.Email!, roles),
            RefreshToken = _jwt.GenerateRefreshToken(user.Id),
            User = new AuthUserDto { Email = user.Email!, Roles = roles, CustomerId = customer?.Id },
            ExpiresAt = DateTime.UtcNow.AddHours(8)
        };
    }
}
