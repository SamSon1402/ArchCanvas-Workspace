import { Body, Controller, Module, Post } from '@nestjs/common';
import { ValidateRequest, ValidateResponse } from '@archcanvas/shared';
import { ValidationService } from './validation.service';

@Controller('validate')
class ValidationController {
  constructor(private readonly validation: ValidationService) {}

  /**
   * Stateless: the canvas posts its current graph on every (debounced) change and
   * gets back findings + per-node status. No persistence needed to validate, which
   * keeps the real-time loop fast.
   */
  @Post()
  validate(@Body() body: ValidateRequest): ValidateResponse {
    return this.validation.validate(body.graph);
  }
}

@Module({
  controllers: [ValidationController],
  providers: [ValidationService],
  exports: [ValidationService],
})
export class ValidationModule {}
