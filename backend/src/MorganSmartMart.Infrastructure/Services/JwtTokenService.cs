using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using MorganSmartMart.Application.Common.Interfaces;

namespace MorganSmartMart.Infrastructure.Services;

public class JwtTokenService : IJwtTokenService
{
    private const string TokenTypeClaim = "typ";
    private const string AccessTokenType = "access";
    private const string RefreshTokenType = "refresh";

    private readonly IConfiguration _config;

    public JwtTokenService(IConfiguration config)
    {
        _config = config;
    }

    public string GenerateToken(string userId, string email, IList<string> roles)
    {
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, userId),
            new(JwtRegisteredClaimNames.Email, email),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
            new(TokenTypeClaim, AccessTokenType)
        };
        foreach (var r in roles) claims.Add(new Claim(ClaimTypes.Role, r));

        return WriteToken(claims, DateTime.UtcNow.AddHours(AccessExpiryHours));
    }

    public string GenerateRefreshToken(string userId)
    {
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, userId),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
            new(TokenTypeClaim, RefreshTokenType)
        };
        return WriteToken(claims, DateTime.UtcNow.AddDays(RefreshExpiryDays));
    }

    public string? ValidateRefreshToken(string refreshToken)
    {
        if (string.IsNullOrWhiteSpace(refreshToken)) return null;

        var jwt = _config.GetSection("Jwt");
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt["Key"]!));

        var parameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwt["Issuer"],
            ValidAudience = jwt["Audience"],
            IssuerSigningKey = key,
            ClockSkew = TimeSpan.FromMinutes(1)
        };

        try
        {
            var handler = new JwtSecurityTokenHandler();
            var principal = handler.ValidateToken(refreshToken, parameters, out var validated);

            // Reject access tokens being submitted to the refresh endpoint.
            var typ = principal.FindFirst(TokenTypeClaim)?.Value;
            if (typ != RefreshTokenType) return null;

            return principal.FindFirst(JwtRegisteredClaimNames.Sub)?.Value;
        }
        catch
        {
            return null;
        }
    }

    private string WriteToken(IEnumerable<Claim> claims, DateTime expires)
    {
        var jwt = _config.GetSection("Jwt");
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt["Key"]!));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: jwt["Issuer"],
            audience: jwt["Audience"],
            claims: claims,
            expires: expires,
            signingCredentials: creds);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    private double AccessExpiryHours =>
        double.Parse(_config["Jwt:ExpiryHours"] ?? "8");

    private double RefreshExpiryDays =>
        double.Parse(_config["Jwt:RefreshExpiryDays"] ?? "30");
}
