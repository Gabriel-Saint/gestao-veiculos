import { type INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import { DomainErrorFilter } from './domain-error.filter.js';

/** Configuração HTTP comum ao main.ts e aos testes e2e. */
export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  app.useGlobalFilters(new DomainErrorFilter());
}
