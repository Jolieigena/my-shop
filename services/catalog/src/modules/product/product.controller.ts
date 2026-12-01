import {Controller} from '@nestjs/common';
import {ModelController} from '../../shared/http/model.controller';
import {ProductService} from './product.service';

@Controller("product")
export class ProductController extends ModelController {
  constructor(service:ProductService) { super(service); }
}
