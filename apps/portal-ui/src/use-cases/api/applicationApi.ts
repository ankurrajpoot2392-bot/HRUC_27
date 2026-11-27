import type { ApplicationItem } from '../../shared/types';
import { MOCK_APPLICATIONS } from '../data/mockData';

const delay = (ms = 300) => new Promise<void>(r => setTimeout(r, ms));

export const applicationApi = {
  getAll: async (): Promise<ApplicationItem[]> => {
    await delay();
    return [...MOCK_APPLICATIONS];
  },
};
