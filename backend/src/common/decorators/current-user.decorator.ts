import { SetMetadata } from '@nestjs/common';

export const CURRENT_USER_KEY = 'currentUser';
export const CurrentUser = () => SetMetadata(CURRENT_USER_KEY, true);