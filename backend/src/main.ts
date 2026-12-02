import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import { existsSync } from 'fs';
import { join } from 'path';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.setGlobalPrefix('api');
  app.enableCors({ origin: process.env.CORS_ORIGIN?.split(',') ?? true });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  // Em produção, a API também serve o build do frontend (mesma origem, sem CORS).
  const webDir = process.env.WEB_DIST_PATH ?? join(__dirname, '..', '..', 'frontend', 'dist');
  if (existsSync(join(webDir, 'index.html'))) {
    app.useStaticAssets(webDir);
    const indexHtml = join(webDir, 'index.html');
    // Fallback de SPA: qualquer GET fora de /api devolve o index.html (vue-router em modo history).
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (req.method !== 'GET' || req.path === '/api' || req.path.startsWith('/api/')) return next();
      res.sendFile(indexHtml);
    });
    Logger.log(`Servindo frontend de ${webDir}`, 'Bootstrap');
  }

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port, '0.0.0.0');
  Logger.log(`HealthTech API rodando na porta ${port} (/api)`, 'Bootstrap');
}
bootstrap();
