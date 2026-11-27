using System.Data;
using System.Globalization;
using System.Net;
using ClosedXML.Excel;
using HRUC.BusinessCommunications.Configuration;
using HRUC.BusinessCommunications.Interfaces;
using HRUC.BusinessCommunications.Models;
using HRUC.BusinessCommunications.Services;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Xunit;

namespace HRUC.PlatformServices.Tests;

public sealed class WeeklyBudgetHolderSummaryTests
{
    [Theory]
    [InlineData("2026-04-02", 15, "2026-03-26T00:00:00Z", "2026-04-01T23:00:00Z")]
    [InlineData("2026-10-29", 16, "2026-10-21T23:00:00Z", "2026-10-29T00:00:00Z")]
    public async Task OnlyTheLondonFourPmSlotQueriesThePreviousUkWeek(
        string thursday, int scheduledHour, string expectedStartUtc, string expectedEndUtc)
    {
        var sql = new RecordingSqlDbHelper([]);
        var api = new RecordingApiHelper();
        var service = CreateService(sql, api);
        var date = DateOnly.ParseExact(thursday, "yyyy-MM-dd", CultureInfo.InvariantCulture);

        var otherHour = scheduledHour == 15 ? 16 : 15;
        await service.SendWeeklySummary(new DateTimeOffset(date.ToDateTime(new TimeOnly(otherHour, 0)), TimeSpan.Zero));
        Assert.Empty(sql.QueryParameters);

        await service.SendWeeklySummary(new DateTimeOffset(date.ToDateTime(new TimeOnly(scheduledHour, 0)), TimeSpan.Zero));

        var parameters = Assert.Single(sql.QueryParameters);
        Assert.Equal(DateTimeOffset.Parse(expectedStartUtc, CultureInfo.InvariantCulture).UtcDateTime,
            parameters.GetType().GetProperty("ToDate")!.GetValue(parameters));
        Assert.Equal(DateTimeOffset.Parse(expectedEndUtc, CultureInfo.InvariantCulture).UtcDateTime,
            parameters.GetType().GetProperty("FromDate")!.GetValue(parameters));
        Assert.Empty(api.Notifications);
    }

    [Fact]
    public async Task SendsOneWorkbookPerRecipientWithAllRowsFromTheirAssignedAreas()
    {
        var firstRow = new WeeklyBudgetHolderSummaryRow
        {
            CostCentreCode = "CC100",
            LocationCode = "LOC1",
            StaffingRequestId = "42",
            RecipientId = "first@example.invalid",
            RecipientResponsibility = "Principal",
            HRUCCode = "1234"
        };
        var sql = new RecordingSqlDbHelper([
            firstRow,
            firstRow with { HRUCCode = "5678" },
            firstRow with { StaffingRequestId = "43", HRUCCode = null },
            firstRow with
            {
                CostCentreCode = "CC200",
                LocationCode = "LOC2",
                StaffingRequestId = "44",
                RecipientId = "FIRST@example.invalid",
                HRUCCode = null
            },
            new WeeklyBudgetHolderSummaryRow
            {
                CostCentreCode = "CC300",
                LocationCode = "LOC3",
                StaffingRequestId = "84",
                RecipientId = "second@example.invalid",
                RecipientResponsibility = "Director"
            }
        ]);
        var api = new RecordingApiHelper();
        var service = CreateService(sql, api);

        await service.SendWeeklySummary(new DateTimeOffset(2026, 4, 2, 15, 0, 0, TimeSpan.Zero));

        Assert.Equal(2, api.Notifications.Count);
        var first = Assert.Single(api.Notifications, notification => notification.To.SequenceEqual(["first@example.invalid"]));
        var second = Assert.Single(api.Notifications, notification => notification.To.SequenceEqual(["second@example.invalid"]));
        Assert.Equal("26/03/2026", first.TemplateData.StartDate);
        Assert.Equal("01/04/2026", first.TemplateData.EndDate);

        var firstRows = ReadWorkbook(first);
        Assert.Equal(4, firstRows.Count);
        Assert.Contains(("CC100", "LOC1", "42", "1234"), firstRows);
        Assert.Contains(("CC100", "LOC1", "42", "5678"), firstRows);
        Assert.Contains(("CC100", "LOC1", "43", ""), firstRows);
        Assert.Contains(("CC200", "LOC2", "44", ""), firstRows);
        Assert.Equal(("CC300", "LOC3", "84", ""), Assert.Single(ReadWorkbook(second)));
    }

    private static WeeklyBudgetHolderSummary CreateService(RecordingSqlDbHelper sql, RecordingApiHelper api) =>
        new(sql, api, NullLogger<WeeklyBudgetHolderSummary>.Instance,
            Options.Create(new WeeklyBudgetHolderSummaryOptions { LogicAppUrl = "https://example.invalid/notify" }));

    private static List<(string CostCentre, string Location, string RequestId, string HrucCode)> ReadWorkbook(
        LogicAppNotificationRequest notification)
    {
        var attachment = Assert.Single(notification.Attachments);
        using var stream = new MemoryStream(Convert.FromBase64String(attachment.ContentBase64));
        using var workbook = new XLWorkbook(stream);
        var worksheet = workbook.Worksheets.Single();
        var columns = worksheet.Row(1).CellsUsed().ToDictionary(cell => cell.GetString(), cell => cell.Address.ColumnNumber);
        Assert.DoesNotContain("Budget Holder Name", columns.Keys);
        Assert.DoesNotContain("Budget Holder Email", columns.Keys);
        Assert.Contains("Budget Holder Responsibilities", columns.Keys);
        return worksheet.RowsUsed().Skip(1).Select(row => (
            row.Cell(columns["Cost Centre"]).GetString(),
            row.Cell(columns["Location"]).GetString(),
            row.Cell(columns["Request ID"]).GetString(),
            row.Cell(columns["HRUC Code"]).GetString())).ToList();
    }

    private sealed class RecordingSqlDbHelper(IReadOnlyList<WeeklyBudgetHolderSummaryRow> rows) : ISqlDbHelper
    {
        public List<object> QueryParameters { get; } = [];

        public Task<IReadOnlyList<T>> QueryAsync<T>(
            string sql, object? parameters, CommandType commandType, CancellationToken cancellationToken)
        {
            Assert.NotNull(parameters);
            QueryParameters.Add(parameters);
            return Task.FromResult<IReadOnlyList<T>>(rows.Cast<T>().ToList());
        }

        public Task<T?> QuerySingleOrDefaultAsync<T>(
            string sql, object? parameters, CommandType commandType, CancellationToken cancellationToken) =>
            throw new NotSupportedException();

        public Task<T?> QueryFirstOrDefaultAsync<T>(
            string sql, object? parameters, CommandType commandType, CancellationToken cancellationToken) =>
            throw new NotSupportedException();

        public Task<int> ExecuteAsync(
            string sql, object? parameters, CommandType commandType, CancellationToken cancellationToken) =>
            throw new NotSupportedException();

        public Task<T?> ExecuteScalarAsync<T>(
            string sql, object? parameters, CommandType commandType, CancellationToken cancellationToken) =>
            throw new NotSupportedException();
    }

    private sealed class RecordingApiHelper : IApiHelper
    {
        public List<LogicAppNotificationRequest> Notifications { get; } = [];

        public Task<ApiPostResult> PostJsonAsync<T>(string url, T payload, CancellationToken cancellationToken = default)
        {
            Notifications.Add(Assert.IsType<LogicAppNotificationRequest>(payload));
            return Task.FromResult(new ApiPostResult(HttpStatusCode.Accepted, null));
        }
    }
}
