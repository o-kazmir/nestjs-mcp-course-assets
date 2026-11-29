import { timingSafeEqual } from 'node:crypto';
import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { config } from '../config.js';

// Стоїть на HTTP-контролері /mcp: перевіряє кожен запит до будь-якого
// інструмента. stdio його не проходить - там клієнт сам запускає процес.
@Injectable()
export class ApiKeyGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const token = request.headers.authorization?.replace(/^Bearer /, '');

    if (!token || !isSameKey(token, config.mcpApiKey)) {
      throw new UnauthorizedException('Missing or invalid API key');
    }
    return true;
  }
}

function isSameKey(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
