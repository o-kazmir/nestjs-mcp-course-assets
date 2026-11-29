import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import { McpExecutionContext } from '@nestjs/mcp';
import { tap } from 'rxjs';

// Той самий NestInterceptor, що й для HTTP: Nest викликає його навколо
// кожного MCP-виклику. Журнал "хто, що і скільки" - перше, що знадобиться в проді.
@Injectable()
export class ToolCallLogger implements NestInterceptor {
  private readonly logger = new Logger('MCP');

  intercept(context: ExecutionContext, next: CallHandler) {
    if (context.getType<string>() !== 'mcp') {
      return next.handle();
    }

    const mcp = McpExecutionContext.create(context);
    const startedAt = Date.now();
    const call = `${mcp.getKind()} ${mcp.getName()} via ${mcp.getContext().transport}`;

    return next.handle().pipe(
      tap({
        next: () => this.logger.log(`${call} - ${Date.now() - startedAt} ms`),
        error: (error: Error) => this.logger.warn(`${call} - failed: ${error.message}`),
      }),
    );
  }
}
