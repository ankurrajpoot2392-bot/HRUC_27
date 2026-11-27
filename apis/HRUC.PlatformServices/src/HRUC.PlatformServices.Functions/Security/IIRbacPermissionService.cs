namespace HRUC.PlatformServices.Functions.Security;
public interface IRbacPermissionService
{
    Task<bool> HasPermissionAsync(
        string tenantId,
        string userObjectId,
        string permission,
        CancellationToken cancellationToken);
}