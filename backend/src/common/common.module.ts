import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User, Wallet, Transaction } from './entities';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';

@Module({
  imports: [TypeOrmModule.forFeature([User, Wallet, Transaction])],
  providers: [JwtAuthGuard, RolesGuard],
  exports: [TypeOrmModule, JwtAuthGuard, RolesGuard],
})
export class CommonModule {}