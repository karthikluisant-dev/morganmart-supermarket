namespace MorganSmartMart.Application.Common.Interfaces;

public interface IJwtTokenService
{
    string GenerateToken(string userId, string email, IList<string> roles);
    string GenerateRefreshToken(string userId);
    /// <summary>Returns the userId if the refresh token is valid, otherwise null.</summary>
    string? ValidateRefreshToken(string refreshToken);
}
