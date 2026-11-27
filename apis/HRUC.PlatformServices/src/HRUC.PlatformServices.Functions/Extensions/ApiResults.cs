using System.Text.Json;
using System.Text.Json.Serialization;
using HRUC.Staffing.Models;
using Microsoft.AspNetCore.Mvc;

namespace HRUC.PlatformServices.Functions.Extensions;

/// <summary>
/// Factory for consistent, camelCase JSON responses across all function endpoints.
/// Uses ContentResult with explicit serialization to avoid dependency on ASP.NET Core output formatter configuration.
/// </summary>
public static class ApiResults
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
    };

    public static ContentResult Ok<T>(T data) =>
        Json(ApiResponse<T>.Ok(data), 200);

    public static ContentResult Created<T>(T data) =>
        Json(ApiResponse<T>.Ok(data), 201);

    public static ContentResult Unauthorized(string message = "Authentication is required.") =>
        Json(ApiResponse.Fail(message), 401);

    public static ContentResult Forbidden(string message = "You do not have permission to perform this action.") =>
        Json(ApiResponse.Fail(message), 403);

    public static ContentResult NotFound(string message = "Resource not found.") =>
        Json(ApiResponse.Fail(message), 404);

    public static ContentResult BadRequest(string message, IEnumerable<string>? errors = null) =>
        Json(ApiResponse.Fail(message, errors), 400);

    public static ContentResult InternalError(string message = "An unexpected error occurred.") =>
        Json(ApiResponse.Fail(message), 500);

    private static ContentResult Json<T>(T payload, int status) => new()
    {
        Content = JsonSerializer.Serialize(payload, JsonOptions),
        ContentType = "application/json; charset=utf-8",
        StatusCode = status,
    };
}
