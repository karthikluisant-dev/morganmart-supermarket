namespace MorganSmartMart.Application.Common.Models;

/// <summary>
/// Generic paginated result wrapper returned by all list endpoints.
///
/// Pagination is opt-in: when the caller passes a positive <c>pageSize</c>
/// the service applies Skip/Take and reports the slice. When the caller omits
/// pagination (or passes <c>pageSize &lt;= 0</c>) the service returns the full
/// filtered set in a single page (Items.Count == Total, Page = 1, TotalPages = 1).
///
/// This lets the same endpoint serve both real list pages (admin tables that
/// page through results) and dropdown / picker callers (forms that need every
/// brand, category, warehouse, etc.) without a second method.
/// </summary>
public class PagedResult<T>
{
    public IEnumerable<T> Items { get; set; } = new List<T>();
    public int Total { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; }
    public int TotalPages { get; set; } = 1;

    public static PagedResult<T> Empty => new() { Items = new List<T>(), Total = 0, Page = 1, PageSize = 0, TotalPages = 1 };
}