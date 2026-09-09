import type { CustomerApi } from './adapter';
import { HttpCustomerApi } from './httpAdapter';
import { MockCustomerApi } from './mock/mockAdapter';
import { env } from '../config/env';

/**
 * VITE_DATA_SOURCE=design -> bundled design data (mock adapter)
 * VITE_DATA_SOURCE=api    -> City Center APIs from the environment module
 */
export const customerApi: CustomerApi = env.dataSource === 'api' ? new HttpCustomerApi() : new MockCustomerApi();
export type { CustomerApi };
