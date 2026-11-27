using Azure;
using System.Text.Json.Serialization;
using Azure.Identity;
using Azure.Monitor.Ingestion;

using HRUC.Audit.Persistence;
using HRUC.BusinessCommunications;
using HRUC.LoggingAndAudit.Configuration;
using HRUC.LoggingAndAudit.Interfaces;
using HRUC.LoggingAndAudit.Services;
using HRUC.PlatformServices.Functions.Middleware;
using HRUC.PlatformServices.Functions.Services.Storage;
using HRUC.Staffing;

using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Http.Json;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Azure.Functions.Worker.Builder;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;
using Microsoft.Identity.Web;

using System.Text.Json;
using Azure.Core.Serialization;

using HRUC.PlatformServices.Functions.Security;
using HRUC.PlatformServices.Functions.Middleware;
using Microsoft.Extensions.DependencyInjection;
using HRUC.BusinessCommunications.Configuration;
using HRUC.BusinessCommunications.Interfaces;

var builder = FunctionsApplication.CreateBuilder(args);

builder.Services.Configure<JsonOptions>(options =>
{
    options.SerializerOptions.Converters.Add(
        new JsonStringEnumConverter());
});

// Azure Functions isolated worker JSON serialization
builder.Services.Configure<WorkerOptions>(options =>
{
    var serializerOptions = new JsonSerializerOptions
    {
        PropertyNameCaseInsensitive = true
    };

    serializerOptions.Converters.Add(
        new JsonStringEnumConverter());

    options.Serializer =
        new JsonObjectSerializer(serializerOptions);
});
   
builder.Configuration
    .AddJsonFile(
        "appsettings.json",
        optional: true,
        reloadOnChange: true)
    .AddJsonFile(
        $"appsettings.{builder.Environment.EnvironmentName}.json",
        optional: true,
        reloadOnChange: true)
    .AddEnvironmentVariables();



var keyVaultUri = builder.Configuration["KeyVaultUri"];

if (!string.IsNullOrWhiteSpace(keyVaultUri))
{
    try
    {
        builder.Configuration.AddAzureKeyVault(
            new Uri(keyVaultUri),
            new DefaultAzureCredential());

        Console.WriteLine(
            "Azure Key Vault configuration loaded successfully.");
    }
    catch (Exception ex) when (
        ex is RequestFailedException ||
        ex is AuthenticationFailedException ||
        ex is CredentialUnavailableException ||
        ex is Azure.Identity.AuthenticationRequiredException ||
        ex is UriFormatException ||
        ex is OperationCanceledException)
    {
        Console.WriteLine(
            $"WARNING: Azure Key Vault is unavailable. " +
            $"Using local configuration. Error: " +
            $"{ex.GetType().Name}");

        // Continue starting the Function App.
        // Existing appsettings.json and environment
        // variables remain available.
    }
}



builder.ConfigureFunctionsWebApplication();



builder.Services.AddApplicationInsightsTelemetryWorkerService();
builder.Services.ConfigureFunctionsApplicationInsights();



builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddMicrosoftIdentityWebApi(
        builder.Configuration,
        "AzureAd");

builder.Services.AddAuthorization();



builder.Services.AddStaffingServices();
builder.Services.AddSingleton<HRUC.BusinessCommunications.Interfaces.IApiHelper, HRUC.BusinessCommunications.Helpers.ApiHelper>();
builder.Services.AddBusinessCommunications(builder.Configuration);

builder.Services.AddSingleton<IBlobStorageService, BlobStorageService>();



builder.Services
    .AddOptions<LogAnalyticsOptions>()
    .Bind(
        builder.Configuration.GetSection(
            LogAnalyticsOptions.SectionName))
    .Validate(
        options => !string.IsNullOrWhiteSpace(options.DceEndpoint),
        "LogAnalytics:DceEndpoint is required.")
    .Validate(
        options => !string.IsNullOrWhiteSpace(options.DcrImmutableId),
        "LogAnalytics:DcrImmutableId is required.")
    .Validate(
        options => !string.IsNullOrWhiteSpace(options.StreamName),
        "LogAnalytics:StreamName is required.")
    .ValidateOnStart();



builder.Services.AddSingleton<DefaultAzureCredential>();



builder.Services.AddSingleton<LogsIngestionClient>(
    serviceProvider =>
    {
        var options = serviceProvider
            .GetRequiredService<IOptions<LogAnalyticsOptions>>()
            .Value;

        var credential = serviceProvider
            .GetRequiredService<DefaultAzureCredential>();

        return new LogsIngestionClient(
            new Uri(options.DceEndpoint),
            credential);
    });

builder.Services.AddSingleton<
    ILogAnalyticsWriter,
    LogAnalyticsWriter>();



builder.Services.AddAuditPersistence(builder.Configuration);

builder.Services.AddSingleton<
    IPlatformEventWriter,
    PlatformEventWriter>();




builder.UseMiddleware<CentralisedExceptionHandling>();


builder.UseWhen<HttpLoggingMiddleware>(context =>
    context.FunctionDefinition.InputBindings.Values
        .Any(binding =>
            binding.Type.Equals(
                "httpTrigger",
                StringComparison.OrdinalIgnoreCase)));


builder.UseWhen<JwtAuthenticationMiddleware>(context =>
    context.FunctionDefinition.InputBindings.Values.Any(
        binding => binding.Type.Equals(
            "httpTrigger",
            StringComparison.OrdinalIgnoreCase)));

// builder.UseWhen<RbacAuthorizationMiddleware>(context =>
//     context.FunctionDefinition.InputBindings.Values.Any(
//         binding => binding.Type.Equals(
//             "httpTrigger",
//             StringComparison.OrdinalIgnoreCase)));

builder.Services.AddScoped<
    IRbacPermissionService,
    SqlRbacPermissionService>();

builder.Build().Run();
