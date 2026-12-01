import {Controller} from '@nestjs/common';
import {ModelController} from '../../shared/http/model.controller';
import {RefundService} from './refund.service';

@Controller("refund")
export class RefundController extends ModelController {
  constructor(service:RefundService) { super(service); }
}
