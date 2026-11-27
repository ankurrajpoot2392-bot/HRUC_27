import { afterEach, expect, it, vi } from 'vitest';

const profile = {
  entraObjectId: 'object-id',
  displayName: 'Person',
  email: 'person@example.com',
  userPrincipalName: 'person@example.com',
  givenName: 'Person',
  surname: 'Example',
  department: null,
  jobTitle: null,
  officeLocation: null,
};

const apiFailure = {
  source: 'fetch-api-client',
  method: 'GET',
  endpoint: '/requisitions/42',
  status: 500,
  failureType: 'http',
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.resetModules();
});

it.each(['none', 'off'])('disables console logging at level %s', async level => {
  vi.stubEnv('VITE_LOG_LEVEL', level);
  vi.stubEnv('VITE_APPLICATIONINSIGHTS_CONNECTION_STRING', '');
  const debug = vi.spyOn(console, 'debug').mockImplementation(() => {});
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  const logger = await import('../../src/shared/telemetry/appInsights');

  logger.trackEntraProfileDiagnostic(profile);
  logger.trackApiFailure(apiFailure);

  expect(debug).not.toHaveBeenCalled();
  expect(error).not.toHaveBeenCalled();
});

it('uses the configured threshold for profile and API failure logs', async () => {
  vi.stubEnv('VITE_LOG_LEVEL', 'debug');
  vi.stubEnv('VITE_APPLICATIONINSIGHTS_CONNECTION_STRING', '');
  const debug = vi.spyOn(console, 'debug').mockImplementation(() => {});
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  const logger = await import('../../src/shared/telemetry/appInsights');

  logger.trackEntraProfileDiagnostic(profile);
  logger.trackApiFailure(apiFailure);

  expect(debug).toHaveBeenCalledWith(
    '[Entra profile diagnostic] Microsoft Graph /me profile:',
    expect.objectContaining({ logLevel: 'debug', entraObjectId: 'object-id' }),
  );
  expect(error).toHaveBeenCalledWith(
    'API request failed',
    expect.objectContaining({ logLevel: 'error', status: '500' }),
  );
});
