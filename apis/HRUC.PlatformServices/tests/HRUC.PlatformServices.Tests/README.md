# Unified host regression checks

These tests verify that all eight functions keep their names, HTTP methods, routes
and authorization levels, and that both libraries' dependencies resolve in one
container. Missing-identity requests retain the original staffing error responses.
Tests use a dummy database connection string and do not write to Azure or SQL.
