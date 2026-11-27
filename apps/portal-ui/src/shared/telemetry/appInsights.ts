import type { SeverityLevel } from '@microsoft/applicationinsights-web';
import type { EntraUserProfile } from '../types';

let appInsights: Promise<import('@microsoft/applicationinsights-web').ApplicationInsights> | undefined;

type LogLevel = 'verbose' | 'debug' | 'information' | 'warning' | 'error' | 'critical' | 'none';
const applicationName = 'HRUC Portal UI';

const logLevelOrder: Record<LogLevel, number> = {
  verbose: 0,
  debug: 1,
  information: 2,
  warning: 3,
  error: 4,
  critical: 5,
  none: 6,
};

function getConfiguredLogLevel(): LogLevel {
  const configured = import.meta.env.VITE_LOG_LEVEL?.trim().toLowerCase() || 'information';
  const normalized = configured === 'info' ? 'information' : configured === 'off' ? 'none' : configured;
  return normalized in logLevelOrder ? normalized as LogLevel : 'information';
}

function isLevelEnabled(level: Exclude<LogLevel, 'none'>): boolean {
  const threshold = getConfiguredLogLevel();
  return threshold !== 'none' && logLevelOrder[level] >= logLevelOrder[threshold];
}

function writeConsole(level: Exclude<LogLevel, 'none'>, message: string, properties?: Record<string, string>): boolean {
  if (!isLevelEnabled(level)) return false;

  const method = level === 'verbose' || level === 'debug'
    ? 'debug'
    : level === 'information'
      ? 'info'
      : level === 'warning'
        ? 'warn'
        : 'error';
  if (properties) console[method](message, properties);
  else console[method](message);
  return true;
}

const appInsightsSeverity: Record<Exclude<LogLevel, 'none'>, SeverityLevel> = {
  verbose: 0 as SeverityLevel,
  debug: 0 as SeverityLevel,
  information: 1 as SeverityLevel,
  warning: 2 as SeverityLevel,
  error: 3 as SeverityLevel,
  critical: 4 as SeverityLevel,
};

interface ApiFailureDetails {
  source: string;
  method: string;
  endpoint: string;
  status: number;
  failureType: string;
  correlationId?: string;
  level?: Exclude<LogLevel, 'none'>;
}

function getAppInsights(connectionString: string): Promise<import('@microsoft/applicationinsights-web').ApplicationInsights> {
  appInsights ??= import('@microsoft/applicationinsights-web').then(({ ApplicationInsights }) => {
    const client = new ApplicationInsights({
      config: {
        connectionString,
        disableExceptionTracking: true,
        disableAjaxTracking: true,
        disableFetchTracking: true,
        enableAutoRouteTracking: false,
      },
    });
    client.loadAppInsights();
    client.addTelemetryInitializer(item => {
      item.tags = item.tags ?? {};
      item.tags['ai.cloud.role'] = applicationName;
    });
    return client;
  }).catch(error => {
    appInsights = undefined;
    throw error;
  });
  return appInsights;
}

export function trackEntraProfileDiagnostic(profile: EntraUserProfile): void {
  const properties: Record<string, string> = { appName: applicationName, logLevel: 'debug' };
  for (const [key, value] of Object.entries(profile)) {
    properties[key] = value ?? '';
  }
  if (!writeConsole('debug', '[Entra profile diagnostic] Microsoft Graph /me profile:', properties)) return;

  const connectionString = import.meta.env.VITE_APPLICATIONINSIGHTS_CONNECTION_STRING?.trim();
  if (!connectionString) return;

  void getAppInsights(connectionString)
    .then(client => client.trackEvent({ name: 'EntraProfileDiagnostic' }, properties))
    .catch(() => {});
}

function sanitizeEndpoint(endpoint: string): string {
  let pathname: string;
  try {
    pathname = new URL(endpoint, 'https://api.invalid').pathname;
  } catch {
    pathname = '/unknown';
  }
  return pathname
    .replace(/\/[0-9a-f]{8}-[0-9a-f-]{27,}/gi, '/{id}')
    .replace(/\/\d+(?=\/|$)/g, '/{id}')
    .replace(/\/[^/]*@[^/]*(?=\/|$)/g, '/{id}');
}

export function createRequestCorrelationId(): string {
  return globalThis.crypto.randomUUID();
}

export function trackApiFailure(details: ApiFailureDetails): void {
  const level = details.level ?? 'error';
  const properties = {
    appName: applicationName,
    source: details.source,
    method: details.method.toUpperCase(),
    endpoint: sanitizeEndpoint(details.endpoint),
    status: String(details.status),
    failureType: details.failureType,
    logLevel: level,
    correlationId: details.correlationId ?? createRequestCorrelationId(),
  };
  if (!writeConsole(level, 'API request failed', properties)) return;

  const connectionString = import.meta.env.VITE_APPLICATIONINSIGHTS_CONNECTION_STRING?.trim();
  if (!connectionString) return;

  void getAppInsights(connectionString)
    .then(client => client.trackException({
      exception: new Error('API request failed'),
      severityLevel: appInsightsSeverity[level],
      properties,
    }))
    .catch(() => {});
}