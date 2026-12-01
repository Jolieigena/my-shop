import {Controller} from '@nestjs/common';
import {ModelController} from '../../shared/http/model.controller';
import {PaymentService} from './payment.service';

@Controller("payment")
export class PaymentController extends ModelController {
  constructor(service:PaymentService) { super(service); }
}
