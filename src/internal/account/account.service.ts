
import {
  Injectable,
  HttpException,
  ServiceUnavailableException,
  BadGatewayException,
} from '@nestjs/common';

import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { isAxiosError } from 'axios';

import { ChangeBalanceParams } from './account.types';

@Injectable()
export class InternalAccountService {
  constructor(
    private readonly config: ConfigService,
    private readonly httpService: HttpService,
  ) {}

  async changeBalance(
    params: ChangeBalanceParams,
  ): Promise<void> {
    const url =
      `${this.config.get('ACCOUNT_URL')}/user/balance`;

    try {
      await this.httpService.axiosRef.post(
        url,
        params,
        {
          timeout: 5000,
        },
      );
    } catch (error) {
      if (isAxiosError(error)) {
        if (error.response) {
          const status = error.response.status;

          if (status >= 400 && status < 500) {
            throw new HttpException(
              error.response.data,
              status,
            );
          }

          throw new BadGatewayException(
            'Account service returned an error',
          );
        }

        throw new ServiceUnavailableException(
          'Account service is unavailable',
        );
      }

      throw error;
    }
  }
}
