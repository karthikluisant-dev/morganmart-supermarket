using MorganSmartMart.Application.Common.Models;
using MorganSmartMart.Application.DTOs.Delivery;

namespace MorganSmartMart.Application.Services;

public interface IRiderService
{
    Task<PagedResult<RiderDto>> GetAllAsync(string? search = null, bool? availableOnly = null, int? page = null, int? pageSize = null);
    Task<RiderDto?> GetByIdAsync(int id);
    Task<RiderDto?> GetByUserIdAsync(string userId);
    Task<RiderDto> CreateAsync(CreateRiderDto dto, string? identityUserId);
    Task<RiderDto?> UpdateAsync(int id, UpdateRiderDto dto);
    Task<bool> DeleteAsync(int id);
    Task<RiderDto?> SetAvailabilityAsync(int id, bool isAvailable);
}
