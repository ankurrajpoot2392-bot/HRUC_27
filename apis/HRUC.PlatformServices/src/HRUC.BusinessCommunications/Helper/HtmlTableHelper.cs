
using System.ComponentModel;
using System.ComponentModel.DataAnnotations;
using System.Globalization;
using System.Net;
using System.Reflection;
using System.Text;
using System.Text.RegularExpressions;

namespace HRUC.BusinessCommunications.Helpers;

public static class HtmlTableHelper
{
    private static readonly CultureInfo UkCulture =
        CultureInfo.GetCultureInfo("en-GB");

    public static string BuildTable<T>(
        IEnumerable<T> records,
        string? heading = null,
        params string[] columns)
    {
        ArgumentNullException.ThrowIfNull(records);

        var items = records.ToList();

        var availableProperties = typeof(T)
            .GetProperties(BindingFlags.Public | BindingFlags.Instance)
            .Where(p => p.CanRead && p.GetIndexParameters().Length == 0)
            .ToArray();

        PropertyInfo[] properties;

        if (columns.Length > 0)
        {
            properties = columns.Select(name =>
                availableProperties.FirstOrDefault(p =>
                    p.Name.Equals(
                        name,
                        StringComparison.OrdinalIgnoreCase))
                ?? throw new ArgumentException(
                    $"Property '{name}' not found on {typeof(T).Name}")
            ).ToArray();
        }
        else
        {
            properties = availableProperties;
        }

        var sb = new StringBuilder();

        if (!string.IsNullOrWhiteSpace(heading))
        {
            sb.Append($"""
                <h2 style="font-family:Arial,sans-serif;
                           color:#17365D;font-size:18px;">
                    {WebUtility.HtmlEncode(heading)}
                </h2>
                """);
        }

        sb.Append("""
            <table cellpadding="0" cellspacing="0" border="0"
                   style="border-collapse:collapse;
                          font-family:Arial,Helvetica,sans-serif;
                          font-size:12px;
                          color:#263238;">
            """);

        // Headers
        sb.Append("<thead><tr>");

        foreach (var property in properties)
        {
            sb.Append($"""
                <th align="left" valign="top"
                    style="background-color:#17365D;
                           color:#FFFFFF;
                           padding:9px 8px;
                           border:1px solid #CBD5E1;
                           font-weight:bold;">
                    {WebUtility.HtmlEncode(GetColumnHeader(property))}
                </th>
                """);
        }

        sb.Append("</tr></thead><tbody>");

        // Data rows
        if (items.Count == 0)
        {
            sb.Append($"""
                <tr>
                    <td colspan="{properties.Length}"
                        style="padding:12px;
                               border:1px solid #CBD5E1;
                               text-align:center;">
                        No records found.
                    </td>
                </tr>
                """);
        }

        for (int i = 0; i < items.Count; i++)
        {
            var background = i % 2 == 0
                ? "#FFFFFF"
                : "#F1F5F9";

            sb.Append($"""<tr bgcolor="{background}">""");

            foreach (var property in properties)
            {
                object? value = property.GetValue(items[i]);

                string formattedValue = FormatValue(value);

                sb.Append($"""
                    <td valign="top"
                        style="padding:8px;
                               border:1px solid #CBD5E1;
                               vertical-align:top;">
                        {WebUtility.HtmlEncode(formattedValue)}
                    </td>
                    """);
            }

            sb.Append("</tr>");
        }

        sb.Append("</tbody></table>");

        return sb.ToString();
    }

    // Single entity overload, using a distinct name
    public static string BuildTableForEntity<T>(
        T entity,
        string? heading = null,
        params string[] columns)
    {
        ArgumentNullException.ThrowIfNull(entity);

        return BuildTable(
            new[] { entity },
            heading,
            columns);
    }

    private static string GetColumnHeader(PropertyInfo property)
    {
        var display = property
            .GetCustomAttribute<DisplayAttribute>();

        if (!string.IsNullOrWhiteSpace(display?.GetName()))
            return display.GetName()!;

        var displayName = property
            .GetCustomAttribute<DisplayNameAttribute>();

        if (displayName != null)
            return displayName.DisplayName;

        // Split PascalCase into readable column headings
        return Regex.Replace(
            Regex.Replace(
                property.Name,
                "([A-Z])([A-Z][a-z])",
                "$1 $2"),
            "([a-z0-9])([A-Z])",
            "$1 $2");
    }

    private static string FormatValue(object? value)
    {
        if (value == null || value == DBNull.Value)
            return "-";

        return value switch
        {
            DateTime dt =>
                dt.ToString("dd/MM/yyyy HH:mm", UkCulture),

            DateTimeOffset dto =>
                dto.ToString("dd/MM/yyyy HH:mm", UkCulture),

            decimal d =>
                d.ToString("N2", UkCulture),

            bool b => b ? "Yes" : "No",

            IFormattable f =>
                f.ToString(null, UkCulture) ?? "-",

            _ => value.ToString() ?? "-"
        };
    }
}
