import {Controller} from '@nestjs/common';
import {ModelController} from '../../shared/http/model.controller';
import {CategoryService} from './category.service';

@Controller("category")
export class CategoryController extends ModelController {
  constructor(service:CategoryService) { super(service); }
}
