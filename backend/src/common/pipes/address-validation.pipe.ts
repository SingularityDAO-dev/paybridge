import { PipeTransform, Injectable, BadRequestException } from '@nestjs/common';
import { isAddress } from 'ethers';

@Injectable()
export class AddressValidationPipe implements PipeTransform {
  transform(value: string): string {
    if (!value) {
      throw new BadRequestException('Address is required');
    }
    
    const normalizedAddress = value.toLowerCase();
    if (!isAddress(normalizedAddress)) {
      throw new BadRequestException(`Invalid Ethereum address: ${value}`);
    }
    
    return normalizedAddress;
  }
}