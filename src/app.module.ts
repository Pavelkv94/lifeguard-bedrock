import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { BedrockModule } from './bedrock/bedrock.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
    }),
    BedrockModule,
  ],
})
export class AppModule {}