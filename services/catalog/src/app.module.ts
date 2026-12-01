import {Module} from '@nestjs/common';
import {DatabaseModule} from './shared/db/database.module';
import {ProductModule} from './modules/product/product.module';
import {CategoryModule} from './modules/category/category.module';
@Module({imports:[DatabaseModule,ProductModule,CategoryModule]})
export class AppModule {}
