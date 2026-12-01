import {Injectable} from '@nestjs/common';
import {Store} from '../../shared/db/store';
import {Model} from '../../shared/db/model';
import {schema} from './payment.model';

/** Add business rules here. Override beforeCreate/beforeUpdate/etc as needed. */
@Injectable()
export class PaymentService extends Model {
  constructor(store:Store) { super(store,"payment",schema); }
}
