import axios from 'axios';
import { getAccessToken, invalidateSession } from '../auth/entraAuth';
import { API_BASE_URL } from '../config/apiConfig';
import { createRequestCorrelationId, trackApiFailure } from '../telemetry/appInsights';
import { getApiErrorMessage } from '../../api/api-client';

const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' }
});

axiosClient.interceptors.request.use(async (config) => {
  const token = await getAccessToken();
  config.headers.Authorization = `Bearer ${token}`;
  config.headers.set('X-Correlation-ID', createRequestCorrelationId());
  return config;
});

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const axiosError = axios.isAxiosError(error) ? error : undefined;
    const status = axiosError?.response?.status ?? 0;
    const correlationId = axiosError?.config?.headers?.get('X-Correlation-ID');
    if (axiosError?.code !== 'ERR_CANCELED') {
      trackApiFailure({
        source: 'axios',
        method: axiosError?.config?.method ?? 'unknown',
        endpoint: axiosError?.config?.url ?? '/unknown',
        status,
        failureType: status ? 'http' : 'network',
        ...(typeof correlationId === 'string' ? { correlationId } : {}),
      });
    }
    if (status === 401) {
      invalidateSession();
    }
    if (axiosError && status) {
      axiosError.message = getApiErrorMessage(status, axiosError.response?.data, axiosError.message);
    }
    return Promise.reject(error);
  }
);

export default axiosClient;
