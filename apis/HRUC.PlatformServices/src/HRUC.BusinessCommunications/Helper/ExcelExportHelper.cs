
using ClosedXML.Excel;
using System.ComponentModel.DataAnnotations;
using System.Globalization;
using System.Reflection;

namespace HRUC.BusinessCommunications.Helpers;

public static class ExcelExportHelper
{
    public const string ContentType =
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

    public static byte[] ToExcel<T>(
        IEnumerable<T> data,
        string worksheetName = "Report")
    {
        ArgumentNullException.ThrowIfNull(data);

        var properties = typeof(T)
            .GetProperties(BindingFlags.Public | BindingFlags.Instance)
            .Where(p => p.CanRead &&
                        p.GetIndexParameters().Length == 0 &&
                        p.GetCustomAttribute<DisplayAttribute>()?.GetAutoGenerateField() != false)
            .ToArray();

        if (properties.Length == 0)
            throw new ArgumentException(
                "Entity has no public properties to export.");

        using var workbook = new XLWorkbook();
        var worksheet = workbook.Worksheets.Add(worksheetName);

        // Create column headers
        for (int col = 0; col < properties.Length; col++)
        {
            var property = properties[col];

            var displayName = property
                .GetCustomAttribute<DisplayAttribute>()
                ?.GetName();

            worksheet.Cell(1, col + 1).Value =
                displayName ?? property.Name;
        }

        // Populate rows
        int row = 2;

        foreach (var item in data)
        {
            for (int col = 0; col < properties.Length; col++)
            {
                var value = properties[col].GetValue(item);
                var cell = worksheet.Cell(row, col + 1);

                switch (value)
                {
                    case null:
                        break;

                    case DateTime dt:
                        cell.Value = dt;
                        cell.Style.DateFormat.Format =
                            "dd/MM/yyyy HH:mm";
                        break;

                    case DateOnly date:
                        cell.Value = date.ToDateTime(TimeOnly.MinValue);
                        cell.Style.DateFormat.Format = "dd/MM/yyyy";
                        break;

                    case decimal number:
                        cell.Value = number;
                        cell.Style.NumberFormat.Format = "#,##0.00";
                        break;

                    case double number:
                        cell.Value = number;
                        break;

                    case float number:
                        cell.Value = number;
                        break;

                    case int number:
                        cell.Value = number;
                        break;

                    case long number:
                        cell.Value = number;
                        break;

                    case bool boolean:
                        cell.Value = boolean;
                        break;

                    default:
                        cell.Value = Convert.ToString(
                            value,
                            CultureInfo.InvariantCulture) ?? "";
                        break;
                }
            }

            row++;
        }

        // Style header
        var header = worksheet.Range(
            1, 1, 1, properties.Length);

        header.Style.Fill.BackgroundColor =
            XLColor.FromHtml("#17365D");

        header.Style.Font.FontColor = XLColor.White;
        header.Style.Font.Bold = true;
        header.Style.Alignment.Vertical =
            XLAlignmentVerticalValues.Center;

        worksheet.Row(1).Height = 25;

        // Freeze header
        worksheet.SheetView.FreezeRows(1);

        // Apply filters when data exists
        if (row > 2)
        {
            worksheet.Range(
                1, 1, row - 1, properties.Length)
                .SetAutoFilter();
        }

        // Adjust column widths
        worksheet.Columns(
            1, properties.Length).AdjustToContents();

        foreach (var column in worksheet.Columns(
            1, properties.Length))
        {
            column.Width = Math.Min(column.Width, 40);
        }

        // Export to memory
        using var stream = new MemoryStream();
        workbook.SaveAs(stream);

        return stream.ToArray();
    }
}
