using System.Text.Json;
using System.Text.Json.Serialization.Metadata;
using HRUC.LoggingAndAudit.Models;

namespace HRUC.LoggingAndAudit.Services;

public static class LogAnalyticsEventSerializer
{
    private static readonly JsonSerializerOptions Options = CreateOptions();

    public static BinaryData Serialize(PlatformEvent platformEvent) =>
        BinaryData.FromObjectAsJson(platformEvent, Options);

    private static JsonSerializerOptions CreateOptions()
    {
        var resolver = new DefaultJsonTypeInfoResolver();
        resolver.Modifiers.Add(typeInfo =>
        {
            if (typeInfo.Type == typeof(PlatformEvent))
            {
                var auditProperty = typeInfo.Properties.Single(property =>
                    property.Name == nameof(PlatformEvent.Audit));
                typeInfo.Properties.Remove(auditProperty);
            }
        });

        return new JsonSerializerOptions { TypeInfoResolver = resolver };
    }
}
