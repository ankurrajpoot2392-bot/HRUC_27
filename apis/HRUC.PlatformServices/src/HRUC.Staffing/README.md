# HRUC Staffing

Class library for the staffing API's models, SQL repositories and application services.
The shared `HRUC.PlatformServices.Functions` host references this project and calls
`AddStaffingServices()` to register its dependencies.

HTTP handlers live in the host's `Functions/Staffing` directory. Runtime configuration
and publishing belong to that host; this project is not a separate Function App.

See the [solution guide](../../README.md) for development, configuration and deployment.
